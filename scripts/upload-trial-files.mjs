// Copies public/ to the trial's R2 bucket under static/, skipping files that are already there. See src/trial.ts.
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';

const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN } = process.env;
const objects = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/r2/buckets/citycomeg-trial-images/objects`;

async function call(url, init = {}, attempt = 1) {
  const response = await fetch(url, { ...init, headers: { Authorization: `Bearer ${CLOUDFLARE_API_TOKEN}` } }).catch((error) => ({ ok: false, status: 0, statusText: error.message }));
  if (response.ok) return response;
  if (attempt === 8 || (response.status >= 400 && response.status < 429)) throw new Error(`${response.status} ${response.statusText} ${url}`);
  // Cloudflare allows 1,200 API calls in five minutes.
  await new Promise((resolve) => setTimeout(resolve, response.status === 429 ? 30_000 : attempt * 1000));
  return call(url, init, attempt + 1);
}

const existing = new Map();
for (let cursor = ''; cursor !== undefined; ) {
  const page = await (await call(`${objects}?prefix=static/&per_page=1000${cursor && `&cursor=${encodeURIComponent(cursor)}`}`)).json();
  for (const { key, etag } of page.result) existing.set(key, etag);
  cursor = page.result_info?.is_truncated ? page.result_info.cursor : undefined;
}

const files = (await readdir('public', { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name !== '_headers')
  .map((entry) => `${entry.parentPath}/${entry.name}`);
let sent = 0;
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let path = files.pop(); path; path = files.pop()) {
      const body = await readFile(path);
      const key = path.replace(/^public/, 'static');
      if (existing.get(key) === createHash('md5').update(body).digest('hex')) continue;
      await call(`${objects}/${key.split('/').map(encodeURIComponent).join('/')}`, { method: 'PUT', body });
      sent += 1;
    }
  }),
);
console.log(`${sent} files uploaded, ${existing.size} were there before`);
