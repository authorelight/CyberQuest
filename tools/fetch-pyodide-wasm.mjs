// Fetch the exact Pyodide WebAssembly binary that matches the checked-in loader.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const destination = path.join(root, 'vendor', 'pyodide', 'pyodide.asm.wasm');
const source = 'https://cdn.jsdelivr.net/pyodide/v314.0.7/full/pyodide.asm.wasm';
fs.mkdirSync(path.dirname(destination), { recursive:true });
if (fs.existsSync(destination) && fs.statSync(destination).size > 1000000) {
  console.log('Pyodide WebAssembly runtime is already present.');
} else {
  const response = await fetch(source);
  if (!response.ok) throw new Error('Could not download matching Pyodide WebAssembly runtime: HTTP ' + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 1000000) throw new Error('Downloaded Pyodide WebAssembly runtime is unexpectedly small.');
  fs.writeFileSync(destination, bytes);
  console.log('Downloaded matching Pyodide WebAssembly runtime (' + (bytes.length / 1048576).toFixed(1) + ' MB).');
}
