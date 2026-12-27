// Key bindings. Page up/down and "." cover common clickers.
const KEYS = {
  ArrowRight: 'next', ArrowDown: 'next', PageDown: 'next', ' ': 'next', Enter: 'next',
  ArrowLeft: 'prev', ArrowUp: 'prev', PageUp: 'prev',
  Home: 'first', End: 'last',
  b: 'black', B: 'black', '.': 'black',
  l: 'laser', L: 'laser',
  Escape: 'end',
};

// Returns the action and the digits typed so far ("number, Enter" jumps to that slide).
export function keyToAction(key, digits = '') {
  if (/^[0-9]$/.test(key)) return { action: null, digits: digits + key };
  if (key === 'Enter' && digits) return { action: { type: 'goto', page: Number(digits) }, digits: '' };
  return { action: KEYS[key] ? { type: KEYS[key] } : null, digits: '' };
}

// Shift+Down and Shift+Up scroll a long note: 1 is down, -1 is up, 0 is no scroll key.
export function scrollStep(key, shift) {
  if (!shift) return 0;
  return key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0;
}

// On a focused button, Enter and Space press the button instead of turning the page.
export function belongsToButton(key, tagName) {
  return tagName === 'BUTTON' && (key === 'Enter' || key === ' ');
}
