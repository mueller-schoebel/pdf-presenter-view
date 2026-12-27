const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseNotes } = require('../lib/notes.js');

test('a slide heading starts the notes of that slide, trimmed', () => {
  const text = '\n# Slide 1\n\n  Hello\n\n## Detail\n#tag\n\n# Slide 3\n*bye*  \n';
  assert.deepEqual(parseNotes(text), { 0: 'Hello\n\n## Detail\n#tag', 2: '*bye*' });
});

test('CRLF, a BOM and trailing spaces after a heading are accepted', () => {
  assert.deepEqual(parseNotes('\uFEFF# Slide 2 \r\na\r\nb\r\n'), { 1: 'a\nb' });
});

test('an empty file has no notes', () => {
  assert.deepEqual(parseNotes(' \n\n'), {});
});

test('a huge slide number stays one entry', () => {
  assert.deepEqual(Object.keys(parseNotes('# Slide 999999999\nx')), ['999999998']);
});

for (const [name, text, line] of [
  ['text before the first heading', '\nSECRET\n# Slide 1\n', 2],
  ['another level 1 heading', '# Slide 1\n# SECRET\n', 2],
  ['a malformed slide number', '# Slide SECRET\n', 1],
  ['a slide number with extra text', '# Slide 1 SECRET\n', 1],
  ['slide number 0', '# Slide 0\n', 1],
  ['a number beyond safe integers', '# Slide 99999999999999999999\n', 1],
  ['a duplicate slide number', '# Slide 1\nSECRET\n# Slide 1\n', 3],
  ['a level 2 slide heading', '# Slide 1\nSECRET\n## Slide 2\n', 3],
  ['a slide heading without a space', '# Slide 1\n#Slide 2 SECRET\n', 2],
  ['a slide heading in lower case', '# Slide 1\n# slide 2\n', 2],
  ['an indented slide heading', '# Slide 1\n  ###slide2\n', 2],
  ['a mistyped first heading', '## SLIDE 1\nSECRET\n', 1],
]) {
  test(`rejects ${name} with the line number and without note text`, () => {
    assert.throws(() => parseNotes(text), (error) => {
      assert.equal(error.line, line);
      assert.doesNotMatch(error.message, /SECRET/);
      return true;
    });
  });
}
