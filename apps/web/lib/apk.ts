/**
 * Where the current APK is stored (APK_URL). Only /apk reads it, so printed QR codes keep
 * pointing at this site while the file or its storage changes. Returns null when unset or not https.
 */
export function apkUrl() {
  const value = process.env.APK_URL?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}
