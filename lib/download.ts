/** Desktop downloads: built by .github/workflows/release.yml and attached to the latest GitHub release. */
export const REPO = "pradhan-not-found/Platen";
const latest = (file: string) => `https://github.com/${REPO}/releases/latest/download/${file}`;

export const DOWNLOADS = {
  mac: { label: "macOS", file: "Platen-mac.dmg", url: latest("Platen-mac.dmg") },
  windows: { label: "Windows", file: "Platen-Setup.exe", url: latest("Platen-Setup.exe") },
  linux: { label: "Linux", file: "Platen-linux.AppImage", url: latest("Platen-linux.AppImage") },
} as const;

/** Phone app: an Android APK built by the same workflow. iPhone installs from Safari (Add to Home Screen). */
export const ANDROID_APK = latest("Platen-android.apk");

export type DesktopOS = keyof typeof DOWNLOADS;

/** Which desktop installer fits this computer; null on phones and tablets. */
export function desktopOS(): DesktopOS | null {
  const ua = navigator.userAgent;
  const touchMac = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1; // iPadOS
  if (/android|iphone|ipad|ipod|mobile/i.test(ua) || touchMac) return null;
  if (/mac/i.test(ua)) return "mac";
  if (/win/i.test(ua)) return "windows";
  if (/linux|x11|cros/i.test(ua)) return "linux";
  return null;
}

/** True inside the Platen desktop app (set by its preload script). */
export const isDesktopApp = () => typeof window !== "undefined" && !!(window as unknown as { platen?: { desktop?: boolean } }).platen?.desktop;
