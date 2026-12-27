// Copies pdf.js and its data files to media/vendor, so a presentation runs without network
// and without node_modules. The data files cover fonts that a PDF does not embed.
import { copyFile, cp, mkdir } from 'node:fs/promises';

await mkdir('media/vendor', { recursive: true });
for (const file of ['pdf.min.mjs', 'pdf.worker.min.mjs']) {
  await copyFile(`node_modules/pdfjs-dist/legacy/build/${file}`, `media/vendor/${file}`);
}
for (const dir of ['cmaps', 'standard_fonts']) {
  await cp(`node_modules/pdfjs-dist/${dir}`, `media/vendor/${dir}`, { recursive: true });
}
