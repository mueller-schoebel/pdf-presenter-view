// Gemeinsames beider Ansichten: Verbindung zum Host und Tastatur.
import { keyToAction, belongsToButton } from './keys.mjs';

export const api = acquireVsCodeApi();
export const send = (action) => api.postMessage(action);

let digits = '';
window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || belongsToButton(event.key, event.target.tagName)) return;
  const result = keyToAction(event.key, digits);
  digits = result.digits;
  if (!result.action && !digits) return;
  event.preventDefault();
  if (result.action) send(result.action);
});

export function fail(container, error) {
  container.textContent = `PDF konnte nicht angezeigt werden: ${error.message}`;
}
