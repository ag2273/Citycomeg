import type { Env } from '../env.ts';
import { HttpError } from '../validate.ts';

const MAX_IMAGE_BYTES = 1_500_000;
/** Half of R2's free 10 GB, because anything above the free amount is billed to the shop owner. */
const MAX_TOTAL_BYTES = 5_000_000_000;

/** Reads the type from the file itself. The name and the declared type can lie. */
function imageType(bytes: Uint8Array): 'webp' | 'jpeg' | 'png' | null {
  const starts = (signature: number[], at = 0) => signature.every((byte, index) => bytes[at + index] === byte);
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return 'webp';
  if (starts([0xff, 0xd8, 0xff])) return 'jpeg';
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  return null;
}

export async function storeImage(env: Env, request: Request): Promise<string> {
  const tooLarge = () => new HttpError(413, 'الصورة أكبر من 1.5 ميجابايت');
  if (Number(request.headers.get('Content-Length')) > MAX_IMAGE_BYTES) throw tooLarge();
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_IMAGE_BYTES) throw tooLarge();
  const type = imageType(bytes);
  if (!type) throw new HttpError(415, 'الملف ليس صورة WebP أو JPEG أو PNG');
  await removeAbandonedUploads(env);
  const total = await env.DB.prepare('SELECT coalesce(sum(bytes), 0) AS total FROM uploads').first<number>('total');
  if (total! + bytes.length > MAX_TOTAL_BYTES) throw new HttpError(409, 'امتلأت مساحة الصور المجانية. احذف صورًا قديمة أولًا');
  const path = `/uploads/${crypto.randomUUID()}.${type}`;
  // Counted before it is stored, so a failure can only make the total too high, never too low.
  await env.DB.prepare('INSERT INTO uploads (path, bytes, created_at) VALUES (?, ?, ?)').bind(path, bytes.length, new Date().toISOString()).run();
  await env.IMAGES.put(path.slice(1), bytes, { httpMetadata: { contentType: `image/${type}` } });
  return path;
}

const SHOWN = `SELECT image.value FROM products, json_each(products.images) AS image
  UNION SELECT image FROM categories WHERE image IS NOT NULL
  UNION SELECT logo FROM brands WHERE logo IS NOT NULL
  UNION SELECT picture.value FROM site_content, json_each(site_content.content, '$.banner.slides') AS slide, json_each(json_array(slide.value ->> 'image', slide.value ->> 'mobileImage')) AS picture
    WHERE picture.value IS NOT NULL`;

/** An image is stored as soon as it is picked. When nothing shows it a day later, the editor was closed without saving. */
async function removeAbandonedUploads(env: Env): Promise<void> {
  const yesterday = new Date(Date.now() - 86_400_000).toISOString();
  const { results } = await env.DB.prepare(`SELECT path FROM uploads WHERE created_at < ? AND path NOT IN (${SHOWN}) LIMIT 100`).bind(yesterday).all<{ path: string }>();
  await remove(env, results);
}

/** Frees the space of those uploaded images that nothing on the site shows any more. */
export async function removeUnusedUploads(env: Env, paths: string[]): Promise<void> {
  if (!paths.some((path) => path.startsWith('/uploads/'))) return;
  const { results } = await env.DB.prepare(`SELECT path FROM uploads WHERE path IN (SELECT value FROM json_each(?)) AND path NOT IN (${SHOWN})`)
    .bind(JSON.stringify(paths))
    .all<{ path: string }>();
  await remove(env, results);
}

async function remove(env: Env, uploads: { path: string }[]): Promise<void> {
  if (!uploads.length) return;
  const paths = uploads.map(({ path }) => path);
  await env.IMAGES.delete(paths.map((path) => path.slice(1)));
  await env.DB.prepare('DELETE FROM uploads WHERE path IN (SELECT value FROM json_each(?))').bind(JSON.stringify(paths)).run();
}
