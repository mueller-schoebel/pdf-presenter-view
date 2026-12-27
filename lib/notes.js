// Parses a notes file: "# Slide N" starts the notes of slide N.
// Errors carry a line number and a fixed reason, never text from the file.
function fail(line, reason) {
  throw Object.assign(new Error(reason), { line });
}

// A line that looks like a slide heading must be one, else its text would go to the slide before.
const SLIDE_LIKE = /^\s*#{1,6}\s*slide\s*\d/i;

// Returns { slideIndex: text } with zero-based indexes.
function parseNotes(text) {
  const sections = new Map();
  let lines;
  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((content, i) => {
    if (content.startsWith('# ') || SLIDE_LIKE.test(content)) {
      const number = Number(content.trimEnd().match(/^# Slide ([1-9]\d*)$/)?.[1]);
      if (!Number.isSafeInteger(number)) fail(i + 1, 'expected "# Slide N" with N from 1');
      if (sections.has(number - 1)) fail(i + 1, `slide ${number} appears twice`);
      lines = [];
      sections.set(number - 1, lines);
    } else if (lines) {
      lines.push(content);
    } else if (content.trim()) {
      fail(i + 1, 'text before the first "# Slide N" heading');
    }
  });
  return Object.fromEntries([...sections].map(([index, body]) => [index, body.join('\n').trim()]));
}

module.exports = { parseNotes };
