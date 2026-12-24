// Copies pdf.js to media/vendor, so a presentation runs without network and without node_modules.
import { copyFile, mkdir } from 'node:fs/promises';

await mkdir('media/vendor', { recursive: true });
for (const file of ['pdf.min.mjs', 'pdf.worker.min.mjs']) {
  await copyFile(`node_modules/pdfjs-dist/legacy/build/${file}`, `media/vendor/${file}`);
}
