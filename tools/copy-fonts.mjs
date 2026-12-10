// Copies the self-hosted IBM Plex WOFF2 subsets from the pinned Fontsource packages.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  ['@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2', 'plex-sans-400.woff2'],
  ['@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-italic.woff2', 'plex-sans-400-italic.woff2'],
  ['@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff2', 'plex-sans-500.woff2'],
  ['@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2', 'plex-sans-600.woff2'],
  ['@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-700-normal.woff2', 'plex-sans-700.woff2'],
  ['@fontsource/ibm-plex-sans-condensed/files/ibm-plex-sans-condensed-latin-500-normal.woff2', 'plex-cond-500.woff2'],
  ['@fontsource/ibm-plex-sans-condensed/files/ibm-plex-sans-condensed-latin-600-normal.woff2', 'plex-cond-600.woff2'],
  ['@fontsource/ibm-plex-sans-condensed/files/ibm-plex-sans-condensed-latin-700-normal.woff2', 'plex-cond-700.woff2'],
  ['@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2', 'plex-mono-400.woff2'],
  ['@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-italic.woff2', 'plex-mono-400-italic.woff2'],
  ['@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2', 'plex-mono-500.woff2'],
  ['@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2', 'plex-mono-600.woff2'],
];

const output = path.join(root, 'fonts');
fs.mkdirSync(output, { recursive:true });
for (const [source, target] of files) {
  const from = path.join(root, 'tools/node_modules', source);
  const to = path.join(output, target);
  if (!fs.existsSync(from)) throw new Error('Missing Fontsource asset: ' + source + '. Run npm ci --prefix tools first.');
  fs.copyFileSync(from, to);
}
const license = path.join(root, 'tools/node_modules/@fontsource/ibm-plex-sans/LICENSE');
if (!fs.existsSync(license)) throw new Error('Missing IBM Plex SIL Open Font License file.');
fs.copyFileSync(license, path.join(output, 'OFL-1.1.txt'));
console.log('Copied ' + files.length + ' self-hosted IBM Plex font files and their licence to /fonts/.');
