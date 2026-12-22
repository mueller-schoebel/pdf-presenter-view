// Tastenbelegung. Bild auf/ab und "." decken uebliche Klicker ab.
const KEYS = {
  ArrowRight: 'next', ArrowDown: 'next', PageDown: 'next', ' ': 'next', Enter: 'next',
  ArrowLeft: 'prev', ArrowUp: 'prev', PageUp: 'prev',
  Home: 'first', End: 'last',
  b: 'black', B: 'black', '.': 'black',
  l: 'laser', L: 'laser',
  Escape: 'end',
};

// Liefert die Aktion und die bisher getippten Ziffern ("Zahl, Enter" springt zur Folie).
export function keyToAction(key, digits = '') {
  if (/^[0-9]$/.test(key)) return { action: null, digits: digits + key };
  if (key === 'Enter' && digits) return { action: { type: 'goto', page: Number(digits) }, digits: '' };
  return { action: KEYS[key] ? { type: KEYS[key] } : null, digits: '' };
}

// Auf einem fokussierten Knopf druecken Enter und Leertaste den Knopf, statt zu blaettern.
export function belongsToButton(key, tagName) {
  return tagName === 'BUTTON' && (key === 'Enter' || key === ' ');
}
