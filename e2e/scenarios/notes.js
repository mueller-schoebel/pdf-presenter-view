// Speaker notes reach the presenter only. A broken notes file gives a warning.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseNotes } = require('../../lib/notes.js');
const { onSlide } = require('../slides.js');
const { within, waitUntil } = require('../wait.js');

const lines = (text) => text.split('\n').map((line) => line.trim()).filter((line) => line.length > 8);

// Everything the audience window holds: all frames, its title and its notifications.
async function audienceText({ page }) {
  const frames = await Promise.all(page.frames()
    .map((frame) => within('read the audience frame', frame.evaluate(() => document.documentElement.outerHTML))));
  return [...frames, await within('read the window title', page.title())].join('\n');
}

module.exports = (scenario) => {
  scenario('note text is visible to the presenter and nowhere in the audience window', async ({ ui, slides, vscode }) => {
    const notes = parseNotes(fs.readFileSync(path.join(vscode.workspace, 'demo.notes.md'), 'utf8'));
    const secrets = Object.values(notes).flatMap(lines);
    assert.ok(secrets.length >= 3, 'the demo deck has notes');
    for (const number of [1, 2, 3]) {
      await ui.press('presenter', String(number), 'Enter');
      await onSlide(ui, slides, number);
      const { frame } = await ui.view('presenter');
      await waitUntil(async () => {
        const shown = await frame.locator('#notes').innerText();
        return lines(notes[number - 1]).every((line) => shown.includes(line));
      }, `the notes of slide ${number} in the presenter`);
      const audience = await audienceText(await ui.view('audience'));
      const popups = (await ui.toasts()).join('\n');
      for (const secret of secrets) {
        assert.ok(!audience.includes(secret), `audience window holds note text: ${secret}`);
        assert.ok(!popups.includes(secret), `a notification holds note text: ${secret}`);
      }
    }
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });

  scenario('Shift+Down and Shift+Up scroll a long note without turning the slide', async ({ ui, slides, vscode }) => {
    const long = Array.from({ length: 60 }, (_, i) => `Sentence number ${i + 1}.`).join('\n');
    fs.writeFileSync(path.join(vscode.workspace, 'demo.notes.md'), `# Slide 1\n\n${long}\n`);
    await ui.startWithF5();
    await ui.presenting();
    const { frame } = await ui.view('presenter');
    const top = () => within('read the scroll position', frame.locator('#notes').evaluate((element) => element.scrollTop));
    await ui.press('presenter', 'Shift+ArrowDown');
    await waitUntil(async () => (await top()) > 0, 'the note to scroll down');
    assert.equal(await ui.counter(), '1 / 3', 'the slide stays');
    await ui.press('presenter', 'Shift+ArrowUp');
    await waitUntil(async () => (await top()) === 0, 'the note to scroll back up');
    await ui.press('audience', 'Shift+ArrowDown');
    await waitUntil(async () => (await top()) > 0, 'the note to scroll down from the audience window');
    assert.equal(await ui.counter(), '1 / 3', 'the slide stays');
    await ui.press('audience', 'Shift+ArrowUp');
    await waitUntil(async () => (await top()) === 0, 'the note to scroll back up from the audience window');
    assert.equal(await ui.counter(), '1 / 3', 'the slide stays');
    await ui.press('presenter', 'ArrowDown');
    await onSlide(ui, slides, 2);
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });

  scenario('without a notes file only the presenter names the expected file', async ({ ui, vscode }) => {
    fs.rmSync(path.join(vscode.workspace, 'demo.notes.md'));
    await ui.startWithF5();
    await ui.presenting();
    const { frame } = await ui.view('presenter');
    await waitUntil(async () => (await frame.locator('#notes').innerText()) === 'No file demo.notes.md.', 'the name of the missing file');
    assert.ok(!(await audienceText(await ui.view('audience'))).includes('No file demo.notes.md'));
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });

  scenario('an invalid notes file gives a warning without note text', async ({ ui, vscode }) => {
    fs.writeFileSync(path.join(vscode.workspace, 'demo.notes.md'), '# Slide 1\n\nfine\n\n# Slide one\n\nSECRET-SENTENCE\n');
    await ui.startWithF5();
    await ui.presenting();
    const warning = await waitUntil(async () => (await ui.toasts()).find((text) => text.includes('demo.notes.md')), 'the warning');
    assert.match(warning, /demo\.notes\.md, line 5: .*Starting without notes/);
    assert.doesNotMatch((await ui.toasts()).join('\n'), /SECRET-SENTENCE/);
    const { frame } = await ui.view('presenter');
    for (const number of [1, 2]) {
      await ui.press('presenter', String(number), 'Enter');
      await waitUntil(async () => (await ui.counter()) === `${number} / 3`, `slide ${number}`);
      await waitUntil(async () => /demo\.notes\.md, line 5: .*No notes are shown/.test(await frame.locator('#notes').innerText()),
        `the reason in the presenter view on slide ${number}`);
      assert.doesNotMatch(await frame.locator('#notes').innerText(), /SECRET-SENTENCE/);
    }
    // Only the audience view: a notification of the window itself may name the file.
    const audience = (await ui.view('audience')).frame;
    assert.equal(await within('read the audience view', audience.evaluate(() => document.body.innerText.trim())), '');
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });
};
