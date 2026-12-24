// Bundles browser scripts and styles into public/build with hashed names, and records those names for the Worker.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const FONTS = [
  ...[400, 500, 600].flatMap((weight) => ['arabic', 'latin'].map((script) => ['ibm-plex-sans-arabic', script, weight, `plex-${script}-${weight}`])),
  ...[600, 700].flatMap((weight) => ['arabic', 'latin'].map((script) => ['alexandria', script, weight, `alexandria-${script}-${weight}`])),
  ['ibm-plex-mono', 'latin', 500, 'plex-mono-500'],
];

await rm('public/build', { recursive: true, force: true });
await Promise.all([mkdir('public/fonts', { recursive: true }), mkdir('src/generated', { recursive: true })]);
await Promise.all(
  FONTS.map(([family, script, weight, name]) =>
    cp(`node_modules/@fontsource/${family}/files/${family}-${script}-${weight}-normal.woff2`, `public/fonts/${name}.woff2`),
  ),
);

const entries = {
  site: 'src/styles/site.css',
  adminStyles: 'src/styles/admin.css',
  store: 'src/client/store.ts',
  cart: 'src/client/cart.tsx',
  admin: 'src/client/admin/main.tsx',
};
const result = await build({
  entryPoints: Object.values(entries),
  outdir: 'public/build',
  entryNames: '[name]-[hash]',
  chunkNames: '[name]-[hash]',
  bundle: true,
  splitting: true,
  format: 'esm',
  minify: true,
  target: ['es2022', 'safari16'],
  jsx: 'automatic',
  jsxImportSource: 'preact',
  external: ['/fonts/*'],
  metafile: true,
});

const addresses = {};
for (const [name, entry] of Object.entries(entries)) {
  const [file, output] = Object.entries(result.metafile.outputs).find(([, output]) => output.entryPoint === entry);
  addresses[name] = file.replace(/^public/, '');
  console.log(name, `${(output.bytes / 1024).toFixed(1)} KB`);
}
await writeFile('src/generated/assets.json', `${JSON.stringify(addresses, null, 2)}\n`);
