// Copies pdf.js and its data files to media/vendor, so a presentation runs without network
// and without node_modules. The data files cover fonts that a PDF does not embed.
import { copyFile, cp, mkdir } from 'node:fs/promises';

await mkdir('media/vendor', { recursive: true });
for (const file of ['pdf.min.mjs', 'pdf.worker.min.mjs']) {
  await copyFile(`node_modules/pdfjs-dist/legacy/build/${file}`, `media/vendor/${file}`);
}
// The image decoders for JPEG 2000 and JBIG2 as JavaScript: the views may not run WebAssembly.
await mkdir('media/vendor/wasm', { recursive: true });
for (const file of ['jbig2_nowasm_fallback.js', 'openjpeg_nowasm_fallback.js']) {
  await copyFile(`node_modules/pdfjs-dist/wasm/${file}`, `media/vendor/wasm/${file}`);
}
for (const dir of ['cmaps', 'standard_fonts']) {
  await cp(`node_modules/pdfjs-dist/${dir}`, `media/vendor/${dir}`, { recursive: true });
}
