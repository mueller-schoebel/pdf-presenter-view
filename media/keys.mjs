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

// Digits that are older than this are forgotten: a stray one must not turn a later Enter into a jump.
const DIGITS_MS = 5_000;
const TOGGLES = new Set(['black', 'laser']);

// Keeps the typed digits. `used` says that the key was for the presentation.
export function createKeyReader(now = () => Date.now()) {
  let digits = '';
  let typedAt = 0;
  let jumped = false;
  return {
    clear() { digits = ''; },
    read(key, repeat = false) {
      // Enter still held after "number, Enter" must not go on from the target slide.
      if (repeat && key === 'Enter' && jumped) return { action: null, used: true };
      if (now() - typedAt > DIGITS_MS) digits = '';
      const result = keyToAction(key, digits);
      digits = result.digits;
      jumped = result.action?.type === 'goto';
      if (digits) typedAt = now();
      const used = Boolean(result.action || digits);
      // A held key repeats. A toggle must not flicker.
      return { action: repeat && TOGGLES.has(result.action?.type) ? null : result.action, used };
    },
  };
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
