import { supabase } from "./supabase";

/**
 * Photos for people and cars, in the public "avatars" bucket (`*_avatars.sql`).
 * Rows keep the file path; a new photo gets a new path, so caches never show an old one.
 */
const BUCKET = "avatars";
const SIZE = 256;

/** Thrown when the browser can't read the picked file as an image. */
export class UnreadableImageError extends Error {
  code = "unreadable_image";
}

export function avatarUrl(path: string | null | undefined): string | undefined {
  return path ? supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : undefined;
}

/** Center-crop to a square and scale to a 256 px JPEG (about 20 KB). */
async function shrink(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new UnreadableImageError();
  }
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(SIZE, side);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // transparent PNGs get a white background, not black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new UnreadableImageError();
  return blob;
}

/** Upload a photo under `folder` ("users/<id>" or "cars/<group id>") and return its path. */
export async function uploadAvatar(folder: string, file: File): Promise<string> {
  const blob = await shrink(file);
  const path = `${folder}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw error;
  return path;
}

/** Best effort: a leftover file only costs a little storage. */
export async function removeAvatar(path: string | null | undefined) {
  if (path) await supabase.storage.from(BUCKET).remove([path]);
}
