// Assemble a clean static-site artifact without shipping build tools or node_modules.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHIPPED, buildManifest, MANIFEST_NAME } from './make-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'dist');
fs.rmSync(output, { recursive:true, force:true });
fs.mkdirSync(output, { recursive:true });

for (const entry of SHIPPED) {
  const source = path.join(root, entry);
  if (!fs.existsSync(source)) continue;
  const destination = path.join(output, entry);
  fs.cpSync(source, destination, { recursive:true });
}
if (!fs.existsSync(path.join(output, 'index.html'))) throw new Error('The assembled site is missing index.html.');
if (!fs.existsSync(path.join(output, 'fonts', 'plex-sans-400.woff2'))) throw new Error('The assembled site is missing its self-hosted font files.');
if (!fs.existsSync(path.join(output, 'vendor', 'pyodide', 'pyodide.mjs'))) throw new Error('The assembled site is missing the Pyodide runtime.');
if (!fs.existsSync(path.join(output, 'vendor', 'pyodide', 'pyodide.asm.wasm'))) throw new Error('The assembled site is missing the Pyodide WebAssembly binary.');

const manifest = buildManifest(output);
fs.writeFileSync(path.join(output, MANIFEST_NAME), JSON.stringify(manifest) + '\n');
console.log(`Assembled dist/ (${manifest.files.length} assets, ${(manifest.bytes / 1048576).toFixed(1)} MB, manifest ${manifest.version}).`);
