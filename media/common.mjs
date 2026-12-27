// Shared by both views: connection to the host and keyboard.
import { createKeyReader, belongsToButton, scrollStep } from './keys.mjs';
import { failureReason } from './failure.mjs';

export const api = acquireVsCodeApi();
export const send = (action) => api.postMessage(action);

// Only the presenter has something to scroll. The audience view asks the host to pass it on.
let scroll = (step) => send({ type: 'scroll', step });
export const scrollWith = (scroller) => { scroll = scroller; };

const keys = createKeyReader();
window.addEventListener('pointerdown', () => keys.clear(), true);
window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || belongsToButton(event.key, event.target.tagName)) return;
  const step = scrollStep(event.key, event.shiftKey);
  if (step) {
    keys.clear();
    event.preventDefault();
    scroll(step);
    return;
  }
  const { action, used } = keys.read(event.key, event.repeat);
  if (!used) return;
  event.preventDefault();
  if (action) send(action);
});

// The host shows the error: nothing is written into the view, which may be on the projector.
export const fail = (error) => send({ type: 'failed', reason: failureReason(error) });
