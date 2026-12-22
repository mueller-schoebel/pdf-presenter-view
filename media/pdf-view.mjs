// Zeichnet PDF-Seiten passend in einen Container, Nachbarseiten werden vorgerendert.
import * as pdfjs from './vendor/pdf.min.mjs';
import * as worker from './vendor/pdf.worker.min.mjs';
import { createPageCache } from './page-cache.mjs';
import { fetchPdf } from './fetch-pdf.mjs';

// Kein Web Worker: Webviews erlauben das Laden nur ueber Umwege, pdf.js nimmt dann dieses Modul.
globalThis.pdfjsWorker = worker;

export async function loadPdf(pdfUrl) {
  const data = await fetchPdf(pdfUrl);
  return pdfjs.getDocument({ data, isEvalSupported: false }).promise;
}

export function createPdfView(container, doc, onPaint = () => {}) {
  const canvas = document.createElement('canvas');
  container.prepend(canvas);
  const cache = createPageCache((index) => renderPage(index, container.clientWidth, container.clientHeight));
  let shown = 0;
  let painted = '';
  let requested = 0;

  async function renderPage(index, width, height) {
    const page = await doc.getPage(index + 1);
    const base = page.getViewport({ scale: 1 });
    const ratio = window.devicePixelRatio || 1;
    const scale = Math.min(width / base.width, height / base.height);
    const viewport = page.getViewport({ scale: scale * ratio });
    const buffer = document.createElement('canvas');
    buffer.width = Math.floor(viewport.width);
    buffer.height = Math.floor(viewport.height);
    await page.render({ canvasContext: buffer.getContext('2d'), viewport }).promise;
    return { buffer, width: base.width * scale, height: base.height * scale };
  }

  // Groesse und Aufloesung gehoeren zum Schluessel (z. B. nach Monitorwechsel).
  const variant = () => `${container.clientWidth}x${container.clientHeight}@${window.devicePixelRatio || 1}`;

  async function show(index) {
    shown = Math.max(0, Math.min(doc.numPages - 1, index));
    const request = ++requested;
    if (!container.clientWidth || !container.clientHeight) return;
    const current = variant();
    const key = `${shown}:${current}`;
    if (key === painted) return;
    const { buffer, width, height } = await cache.get(shown, current);
    if (request !== requested) return; // inzwischen weitergeblaettert
    painted = key;
    canvas.width = buffer.width;
    canvas.height = buffer.height;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.getContext('2d').drawImage(buffer, 0, 0);
    onPaint();
    for (const next of [shown + 1, shown - 1]) {
      if (next >= 0 && next < doc.numPages) cache.get(next, current);
    }
    cache.keepAround(shown);
  }

  new ResizeObserver(() => show(shown)).observe(container);

  // Wechsel auf einen Bildschirm mit anderer Skalierung aendert die Groesse oft nicht.
  (function watchRatio() {
    window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
      .addEventListener('change', () => { show(shown); watchRatio(); }, { once: true });
  })();

  return { show, canvas };
}
