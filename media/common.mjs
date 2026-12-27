// Shared by both views: connection to the host and keyboard.
import { keyToAction, belongsToButton, scrollStep } from './keys.mjs';
import { failureReason } from './failure.mjs';

export const api = acquireVsCodeApi();
export const send = (action) => api.postMessage(action);

// Only the presenter has something to scroll.
let scroll;
export const scrollWith = (scroller) => { scroll = scroller; };

let digits = '';
window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || belongsToButton(event.key, event.target.tagName)) return;
  const step = scroll && scrollStep(event.key, event.shiftKey);
  if (step) {
    digits = '';
    event.preventDefault();
    scroll(step);
    return;
  }
  const result = keyToAction(event.key, digits);
  digits = result.digits;
  if (!result.action && !digits) return;
  event.preventDefault();
  if (result.action) send(result.action);
});

// The host shows the error: nothing is written into the view, which may be on the projector.
export const fail = (error) => send({ type: 'failed', reason: failureReason(error) });
