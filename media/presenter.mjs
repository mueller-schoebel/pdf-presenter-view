import { loadPdf, createPdfView } from './pdf-view.mjs';
import { attachLaser } from './laser.mjs';
import { api, send, fail } from './common.mjs';
import { createNotesView } from './notes-view.mjs';

const byId = (id) => document.getElementById(id);
const current = byId('current');
const upcoming = byId('next');
let notes = [];
let startedAt = Date.now();
let state;

const notesView = createNotesView(byId('notes'));
const showNotes = () => notesView.show(state?.index ?? 0, notes);

function tick() {
  const seconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
  const two = (n) => String(n).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  byId('timer').textContent = `${hours ? `${hours}:` : ''}${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
}

for (const button of document.querySelectorAll('button')) {
  button.addEventListener('click', () => {
    send({ type: button.dataset.type });
    button.blur(); // sonst loesen Leertaste und Enter den Knopf erneut aus
  });
}

try {
  const doc = await loadPdf(document.body.dataset.pdf);
  const laser = attachLaser(current, send);
  const view = createPdfView(current, doc, () => state && laser.render(state));
  const next = createPdfView(upcoming, doc);
  window.addEventListener('message', ({ data }) => {
    if (data.type === 'deck') {
      notes = data.notes;
      startedAt = Date.now() - data.elapsedMs;
      tick();
      showNotes();
    }
    if (data.type !== 'state') return;
    state = data.state;
    const last = state.index >= doc.numPages - 1;
    view.show(state.index);
    upcoming.hidden = last;
    byId('end').hidden = !last;
    if (!last) next.show(state.index + 1);
    laser.render(state);
    current.classList.toggle('dark', state.black);
    byId('counter').textContent = `${state.index + 1} / ${doc.numPages}`;
    byId('progress').style.width = `${((state.index + 1) / doc.numPages) * 100}%`;
    document.querySelector('[data-type="black"]').setAttribute('aria-pressed', String(state.black));
    document.querySelector('[data-type="laser"]').setAttribute('aria-pressed', String(state.laser));
    showNotes();
  });
  setInterval(tick, 500);
  api.postMessage({ type: 'ready', pageCount: doc.numPages });
} catch (error) {
  fail(current, error);
}
