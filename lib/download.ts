/** The Android app is built by .github/workflows/release.yml and attached to the latest GitHub release. */
export const REPO = "pradhan-not-found/Platen";
const latest = (file: string) => `https://github.com/${REPO}/releases/latest/download/${file}`;

/** Phone app: an Android APK. iPhone installs from Safari (Add to Home Screen). */
export const ANDROID_APK = latest("Platen-android.apk");
