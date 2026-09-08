// Profile photos. There's no object store in this project (Supabase Postgres
// only), so a photo is downscaled to a square in the browser and stored as a
// data URL in `planorama.users.avatar_url` — the same column Google sign-in
// fills with a hosted photo URL.

export const AVATAR_PX = 256;                       // stored square, in pixels
export const AVATAR_MAX_UPLOAD = 8 * 1024 * 1024;   // 8 MB source file
export const AVATAR_MAX_STORED = 400_000;           // chars of data URL (~290 KB)
export const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const AVATAR_ACCEPT = AVATAR_TYPES.join(",");

const DATA_URL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

/** Server-side guard: is this something we're willing to store in avatar_url? */
export function isStorableAvatar(value: string): boolean {
  if (DATA_URL.test(value)) return value.length <= AVATAR_MAX_STORED;
  // Google profile photos arrive as plain https URLs from the OAuth callback.
  return /^https:\/\/\S+$/.test(value) && value.length <= 500;
}

function loadImage(file: File): Promise<CanvasImageSource & { width: number; height: number }> {
  if (typeof createImageBitmap === "function") {
    // `from-image` applies EXIF rotation, so phone photos aren't sideways.
    return createImageBitmap(file, { imageOrientation: "from-image" });
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That image couldn't be read.")); };
    img.src = url;
  });
}

/**
 * Browser-only: centre-crop `file` to a square, downscale it to AVATAR_PX and
 * return a JPEG data URL small enough to keep in the database (~15 KB).
 */
export async function fileToAvatarDataUrl(file: File): Promise<string> {
  if (!AVATAR_TYPES.includes(file.type)) throw new Error("Please choose a JPG, PNG, GIF, or WebP image.");
  if (file.size > AVATAR_MAX_UPLOAD) throw new Error("That image is over 8 MB — pick a smaller one.");

  const img = await loadImage(file);
  const side = Math.min(img.width, img.height);
  if (!side) throw new Error("That image couldn't be read.");

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = AVATAR_PX;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser couldn't process that image.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, AVATAR_PX, AVATAR_PX);
  if ("close" in img && typeof img.close === "function") img.close();

  const url = canvas.toDataURL("image/jpeg", 0.82);
  if (!isStorableAvatar(url)) throw new Error("That image couldn't be processed — try another one.");
  return url;
}
