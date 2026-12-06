/**
 * Where the current APK is stored (APK_URL). Only /apk reads it, so printed QR codes keep
 * pointing at this site while the file or its storage changes. Unset: the APK attached to the
 * latest GitHub release. Returns null when set to something that is not https.
 */
export const DEFAULT_APK_URL = "https://github.com/orbyte-1024/olympe/releases/latest/download/olympe.apk";

export function apkUrl() {
  const value = process.env.APK_URL?.trim() || DEFAULT_APK_URL;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}
