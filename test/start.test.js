const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const fake = require('./fake-vscode.js');
const extension = require('../extension.js');

extension.activate({ subscriptions: [], extensionUri: fake.uri('/ext') });
const start = (arg) => fake.registered['pdfPresenterView.start'](arg);
const open = () => fake.panels.filter((p) => !p.disposed);
beforeEach(() => { extension.deactivate(); fake.reset(); });

function deck(name, { notes, modified = 1000, ext = 'pdf' } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'start-'));
  const pdf = path.join(dir, `${name}.${ext}`);
  fs.writeFileSync(pdf, 'PDF');
  fs.utimesSync(pdf, modified, modified);
  if (notes !== undefined) fs.writeFileSync(path.join(dir, `${name}.notes.md`), notes);
  return pdf;
}

test('the list shows PDF files, newest first, marks notes and starts the choice', async () => {
  fake.files.push(deck('old', { modified: 1000 }), deck('new', { modified: 2000, notes: '# Slide 1\nx', ext: 'PDF' }));
  fake.choose = (items) => items[0];
  await start();
  const [first, second, other] = fake.picks[0];
  assert.deepEqual([first.label, second.label], ['new.PDF', 'old.pdf']);
  assert.match(first.description, /notes/);
  assert.equal(second.description, '');
  assert.equal(first.detail, 'new.PDF');
  assert.equal(other.label, 'Choose another PDF file…');
  assert.match(fake.globs[0][0], /pdf.*PDF/);
  assert.match(fake.globs[0][1], /node_modules/);
  assert.equal(open().length, 2);
});

test('an active PDF tab starts without asking', async () => {
  fake.activeTab = { input: { uri: fake.uri(deck('tab', { ext: 'PDF' })) } };
  await start();
  assert.equal(fake.picks.length, 0);
  assert.equal(open().length, 2);
});

test('a missing PDF gives an error and no windows', async () => {
  await start(fake.uri('/does/not/exist.pdf'));
  assert.match(fake.errors[0], /No PDF found/);
  assert.equal(open().length, 0);
});

test('a second start closes the first presentation', async () => {
  await start(fake.uri(deck('a')));
  await start(fake.uri(deck('b')));
  assert.equal(open().length, 2);
});

test('one unreadable entry does not break the list', async () => {
  fake.files.push('/does/not/exist.pdf', deck('here'));
  await start();
  assert.equal(fake.picks[0][0].label, 'here.pdf');
});

async function present(notes, pageCount = 1) {
  fake.pageCount = pageCount;
  await start(fake.uri(deck('talk', { notes })));
  const [presenter, audience] = open();
  for (const panel of [presenter, audience, presenter, audience]) panel.send({ type: 'ready', pageCount });
  const seen = JSON.stringify([audience.messages, audience.webview.html, fake.warnings, fake.errors]);
  return { presenter, audience, seen };
}

test('note text reaches the presenter, never the audience or a notification', async () => {
  const { presenter, seen } = await present('# Slide 1\nSENTINEL one\n\n# Slide 7\nSENTINEL seven\n');
  assert.match(JSON.stringify(presenter.messages), /SENTINEL one/);
  assert.doesNotMatch(seen, /SENTINEL/);
});

test('slides beyond the page count raise one warning with numbers only', async () => {
  await present('# Slide 2\nSENTINEL\n# Slide 7\n# Slide 5\n', 3);
  assert.deepEqual(fake.warnings, ['talk.notes.md has notes for slides beyond the page count (3): 5, 7.']);
});

for (const notes of ['SENTINEL\n# Slide 1\n', '# SENTINEL\n', '# Slide 1\nSENTINEL\n# Slide 1\nSENTINEL\n']) {
  test(`an invalid notes file starts without notes and never quotes it: ${JSON.stringify(notes)}`, async () => {
    const { presenter, seen } = await present(notes);
    assert.match(fake.warnings[0], /talk\.notes\.md.*line \d/);
    assert.equal(open().length, 2);
    assert.doesNotMatch(seen + JSON.stringify(presenter.messages), /SENTINEL/);
  });
}
