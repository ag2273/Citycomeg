import { server } from './api.ts';

const MAX_SIDE = 1000;

/** Shrinks a photo in the browser, so a phone picture of several megabytes becomes about 100 KB before it is sent. */
export async function uploadImage(file: File): Promise<string> {
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file);
  } catch {
    throw new Error('تعذر فتح الملف. اختر صورة JPG أو PNG أو WebP');
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  // Safari cannot write WebP and falls back to PNG, which is far larger than JPEG for photos.
  let blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
  if (blob?.type !== 'image/webp') {
    const context = canvas.getContext('2d')!;
    context.globalCompositeOperation = 'destination-over';
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  }
  if (!blob) throw new Error('تعذر تجهيز الصورة، جرّب صورة أخرى');
  return server.uploadImage(blob);
}
