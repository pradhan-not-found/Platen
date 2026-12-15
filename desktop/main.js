// Platen desktop: the Platen site, bundled, in its own window. No account, no sign-up.
const { app, BrowserWindow, protocol, shell, dialog, net, session } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

const REPO = "pradhan-not-found/Platen";
const SITE = path.join(__dirname, "site");
const START = "app://platen/write/";

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
};

/** Map app://platen/<path> onto the exported site, Next-style: /write/ → write/index.html. */
function resolve(urlPath) {
  let p = path.normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, "");
  let file = path.join(SITE, p);
  if (!file.startsWith(SITE)) return null;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  else if (!fs.existsSync(file) && !path.extname(file)) file = path.join(file, "index.html");
  return fs.existsSync(file) ? file : null;
}

function serve() {
  protocol.handle("app", (req) => {
    const file = resolve(new URL(req.url).pathname) ?? path.join(SITE, "404.html");
    const body = fs.readFileSync(file);
    let type = TYPES[path.extname(file).toLowerCase()];
    // generated icons have no extension: sniff PNG
    if (!type) type = body.subarray(0, 4).toString("hex") === "89504e47" ? "image/png" : "application/octet-stream";
    return new Response(body, { status: file.endsWith("404.html") ? 404 : 200, headers: { "content-type": type } });
  });
}

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 380,
    minHeight: 560,
    title: "Platen",
    backgroundColor: "#fdfdfc",
    show: false,
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true, spellcheck: false },
  });
  win.once("ready-to-show", () => win.show());

  // anything outside the app opens in the user's browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith("app://")) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (!url.startsWith("app://")) {
      e.preventDefault();
      shell.openExternal(url);
    }
  });

  win.loadURL(START);

  // headless capture for screenshots / smoke tests: PLATEN_SHOT=out.png
  if (process.env.PLATEN_SHOT) {
    win.webContents.once("did-finish-load", () =>
      setTimeout(async () => {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(process.env.PLATEN_SHOT, img.toPNG());
        app.quit();
      }, 2500),
    );
  }
}

/* ---- updates: compare with the latest GitHub release and offer it, quietly ---- */
const newer = (a, b) => {
  const pa = a.replace(/^v/, "").split(".").map(Number);
  const pb = b.replace(/^v/, "").split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
};
const ASSET = { darwin: "Platen-mac.dmg", win32: "Platen-Setup.exe", linux: "Platen-linux.AppImage" };

async function checkForUpdates() {
  try {
    const res = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { accept: "application/vnd.github+json" } });
    if (!res.ok) return;
    const rel = await res.json();
    if (!rel.tag_name || !newer(rel.tag_name, app.getVersion())) return;
    const { response } = await dialog.showMessageBox(win, {
      type: "info",
      buttons: ["Download update", "Later"],
      defaultId: 0,
      cancelId: 1,
      title: "Platen",
      message: `A new Platen is ready (${rel.tag_name}).`,
      detail: "Your letters stay where they are. Install the new version over this one.",
    });
    if (response === 0) shell.openExternal(`https://github.com/${REPO}/releases/latest/download/${ASSET[process.platform] ?? ""}`);
  } catch {}
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(async () => {
    // the site's offline service worker is for browsers; here every file is local already
    await session.defaultSession.clearStorageData({ storages: ["serviceworkers"] }).catch(() => {});
    serve();
    createWindow();
    if (!process.env.PLATEN_SHOT) {
      setTimeout(checkForUpdates, 5000);
      setInterval(checkForUpdates, 6 * 60 * 60 * 1000);
    }
    app.on("activate", () => BrowserWindow.getAllWindows().length === 0 && createWindow());
  });
  app.on("window-all-closed", () => process.platform !== "darwin" && app.quit());
}
