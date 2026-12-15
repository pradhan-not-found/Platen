/**
 * Story card: a 1080×1920 sheet of textured paper with the words set in the
 * typewriter face, centred, and the "platen." mark at the foot. Made for
 * Instagram / WhatsApp stories, or anywhere an image can be shared.
 */

export const SW = 1080;
export const SH = 1920;

const PAPER = "#f1ece1";
const INK = "#1b1917";

/** The letter face: the same serif as the landing paragraph (var(--text)). */
function typeFamily() {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--text").trim();
  return v || `"Martina Plantijn", "Iowan Old Style", Georgia, serif`;
}

let markImg: Promise<HTMLImageElement> | null = null;
function loadMark() {
  if (!markImg)
    markImg = new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = "/wordmark.png";
    });
  return markImg;
}

/** Seeded random so the same words always get the same sheet. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Laid paper: warm base, soft fibres, fine grain and a gentle vignette. */
function paper(g: CanvasRenderingContext2D, rand: () => number) {
  g.fillStyle = PAPER;
  g.fillRect(0, 0, SW, SH);

  // broad tonal clouds
  for (let i = 0; i < 26; i++) {
    const x = rand() * SW, y = rand() * SH, r = 240 + rand() * 520;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = rand() > 0.5;
    grd.addColorStop(0, dark ? "rgba(120,96,60,0.045)" : "rgba(255,255,250,0.07)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, SW, SH);
  }

  // fibres
  g.lineCap = "round";
  for (let i = 0; i < 900; i++) {
    const x = rand() * SW, y = rand() * SH, len = 6 + rand() * 26, a = rand() * Math.PI;
    g.strokeStyle = rand() > 0.5 ? `rgba(110,90,60,${0.04 + rand() * 0.06})` : `rgba(255,255,255,${0.12 + rand() * 0.12})`;
    g.lineWidth = 0.6 + rand() * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + (rand() - 0.5) * 6, y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.stroke();
  }

  // grain
  const img = g.getImageData(0, 0, SW, SH);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 14;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n * 0.9;
  }
  g.putImageData(img, 0, 0);

  // vignette
  const v = g.createRadialGradient(SW / 2, SH / 2, SH * 0.25, SW / 2, SH / 2, SH * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(70,50,20,0.16)");
  g.fillStyle = v;
  g.fillRect(0, 0, SW, SH);
}

function wrap(g: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  for (const para of text.replace(/\r/g, "").split("\n")) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width <= max || !line) line = next;
      else {
        out.push(line);
        line = word;
      }
    }
    if (line) out.push(line);
  }
  while (out.length && !out[out.length - 1]) out.pop();
  return out;
}

/** Type one line letter by letter, with the small wobble of a real typebar. */
function typeLine(g: CanvasRenderingContext2D, line: string, cx: number, y: number, rand: () => number) {
  const w = g.measureText(line).width;
  let x = cx - w / 2;
  for (const ch of line) {
    const cw = g.measureText(ch).width;
    g.globalAlpha = 0.86 + rand() * 0.14;
    g.fillText(ch, x + (rand() - 0.5) * 0.9, y + (rand() - 0.5) * 1.4);
    x += cw;
  }
  g.globalAlpha = 1;
}

export async function makeStory({ text, from }: { text: string; from?: string }) {
  const c = document.createElement("canvas");
  c.width = SW;
  c.height = SH;
  const g = c.getContext("2d")!;
  const body = text.trim() || "Some words deserve more than a text message.";
  const rand = rng(hash(body + (from ?? "")));
  paper(g, rand);

  await document.fonts?.ready;
  const fam = typeFamily();

  // largest size that fits the words in the middle of the sheet
  const maxW = SW - 220;
  const maxH = SH - 760;
  let size = 84;
  let lines: string[] = [];
  for (; size >= 26; size -= 2) {
    g.font = `400 ${size}px ${fam}`;
    lines = wrap(g, body, maxW);
    if (lines.length * size * 1.42 <= maxH) break;
  }
  const lh = size * 1.42;
  g.font = `400 ${size}px ${fam}`;
  g.fillStyle = INK;
  g.textBaseline = "middle";
  const top = SH / 2 - 60 - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, i) => typeLine(g, l, SW / 2, top + i * lh, rand));

  // signature
  if (from?.trim()) {
    g.font = `400 ${Math.round(size * 0.62)}px ${fam}`;
    g.globalAlpha = 0.8;
    const sig = `— ${from.trim()}`;
    g.fillText(sig, SW / 2 - g.measureText(sig).width / 2, top + (lines.length - 1) * lh + lh * 1.5);
    g.globalAlpha = 1;
  }

  // the platen. mark, inked onto the foot of the sheet
  try {
    const mark = await loadMark();
    const mw = 250;
    const mh = (mark.height / mark.width) * mw;
    const t = document.createElement("canvas");
    t.width = mw;
    t.height = mh;
    const tg = t.getContext("2d")!;
    tg.drawImage(mark, 0, 0, mw, mh);
    tg.globalCompositeOperation = "source-in";
    tg.fillStyle = INK;
    tg.fillRect(0, 0, mw, mh);
    g.globalAlpha = 0.9;
    g.drawImage(t, (SW - mw) / 2, SH - 230 - mh / 2);
    g.globalAlpha = 1;
  } catch {}
  return new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/png"));
}

/** Share to Instagram / WhatsApp / anything via the system sheet; fall back to a download. */
/* Inside the Android app the WebView has no Web Share or downloads: use Capacitor's native plugins. */
type NativePlugins = {
  Filesystem?: { writeFile: (o: { path: string; data: string; directory: string }) => Promise<{ uri: string }> };
  Share?: { share: (o: { title?: string; files?: string[]; dialogTitle?: string }) => Promise<unknown> };
};
type CapacitorGlobal = { isNativePlatform?: () => boolean; Plugins?: NativePlugins };

function nativePlugins(): Required<NativePlugins> | null {
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  if (!cap?.isNativePlatform?.() || !cap.Plugins?.Filesystem || !cap.Plugins?.Share) return null;
  return cap.Plugins as Required<NativePlugins>;
}

const toBase64 = (blob: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] ?? "");
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });

export async function shareStory(opts: { text: string; from?: string; name?: string }) {
  const blob = await makeStory(opts);
  const native = nativePlugins();
  if (native) {
    const { uri } = await native.Filesystem.writeFile({ path: `${opts.name ?? "platen"}.png`, data: await toBase64(blob), directory: "CACHE" });
    try {
      await native.Share.share({ title: "Platen", files: [uri], dialogTitle: "Share your letter" });
      return "shared" as const;
    } catch {
      return "cancelled" as const;
    }
  }
  const file = new File([blob], `${opts.name ?? "platen"}.png`, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "Platen" });
      return "shared" as const;
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return "cancelled" as const;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return "downloaded" as const;
}
