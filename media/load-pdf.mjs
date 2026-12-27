// Opens the PDF with pdf.js, from the bytes of the host.
import * as pdfjs from './vendor/pdf.min.mjs';
import * as worker from './vendor/pdf.worker.min.mjs';
import { receivePdf } from './receive-pdf.mjs';

// No Web Worker: webviews only allow loading it with tricks, so pdf.js uses this module.
globalThis.pdfjsWorker = worker;

export async function loadPdf(send) {
  const data = await receivePdf(send);
  // Character maps and standard fonts for PDFs that do not embed them, and image decoders.
  const vendor = (folder) => new URL(`./vendor/${folder}/`, import.meta.url).href;
  return pdfjs.getDocument({
    data,
    // The content security policy forbids WebAssembly: take the JavaScript decoders.
    useWasm: false,
    wasmUrl: vendor('wasm'),
    cMapUrl: vendor('cmaps'),
    cMapPacked: true,
    standardFontDataUrl: vendor('standard_fonts'),
  }).promise;
}
