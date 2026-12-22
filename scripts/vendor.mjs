// Kopiert pdf.js nach media/vendor, damit die Praesentation ohne Netz und ohne node_modules laeuft.
import { copyFile, mkdir } from 'node:fs/promises';

await mkdir('media/vendor', { recursive: true });
for (const file of ['pdf.min.mjs', 'pdf.worker.min.mjs']) {
  await copyFile(`node_modules/pdfjs-dist/legacy/build/${file}`, `media/vendor/${file}`);
}
