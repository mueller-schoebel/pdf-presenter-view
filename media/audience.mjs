import { loadPdf } from './load-pdf.mjs';
import { createPdfView } from './pdf-view.mjs';
import { attachLaser } from './laser.mjs';
import { api, send, fail } from './common.mjs';

const container = document.getElementById('current');

try {
  const doc = await loadPdf(send);
  let state;
  const laser = attachLaser(container, send);
  const report = (index, failed) => send({ type: 'audienceSlide', index, failed });
  const view = createPdfView(container, doc, () => state && laser.render(state), report);
  window.addEventListener('message', ({ data }) => {
    if (data.type !== 'state') return;
    state = data.state;
    view.canvas.style.visibility = state.black ? 'hidden' : 'visible';
    view.show(state.index);
    laser.render(state);
  });
  api.postMessage({ type: 'ready', pageCount: doc.numPages });
} catch (error) {
  fail(error);
}
