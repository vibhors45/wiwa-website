// Raises the Server Action upload limit from 1 MB to 4 MB so event posters and photos (up to 3 MB) can be saved.
// Safe to run more than once. It only edits next.config when it can do so without touching anything else.
import fs from 'node:fs';

const LIMIT = '4mb'; // Vercel itself rejects request bodies above about 4.5 MB
const block = `experimental: { serverActions: { bodySizeLimit: '${LIMIT}' } },`;
const file = ['next.config.ts', 'next.config.mjs', 'next.config.js', 'next.config.cjs'].find((n) => fs.existsSync(n));

if (!file) {
  fs.writeFileSync('next.config.mjs', `/** @type {import('next').NextConfig} */\nconst nextConfig = {\n  ${block}\n};\n\nexport default nextConfig;\n`);
  console.log('Created next.config.mjs with the upload limit.');
  process.exit(0);
}
const src = fs.readFileSync(file, 'utf8');
if (/bodySizeLimit/.test(src)) {
  console.log(`${file} already sets bodySizeLimit. Make sure it is '${LIMIT}' or higher (and below 4.5mb).`);
  process.exit(0);
}
if (/experimental\s*:/.test(src)) {
  console.error(`${file} already has an "experimental" block. Add this inside it, then run the build again:\n  serverActions: { bodySizeLimit: '${LIMIT}' },`);
  process.exit(2);
}
const m = src.match(/(?:NextConfig\s*=|nextConfig\s*=|config\s*=|module\.exports\s*=|export\s+default)\s*\{/);
if (!m) {
  console.error(`Could not find the config object in ${file}. Add this line inside it, then run the build again:\n  ${block}`);
  process.exit(2);
}
const at = m.index + m[0].length;
fs.writeFileSync(file, src.slice(0, at) + `\n  ${block}` + src.slice(at));
console.log(`Updated ${file}: upload limit is now ${LIMIT}.`);
