// Window steps that wait for events of VS Code, each with a time limit.
const vscode = require('vscode');

// Resolves with the first value given to `done`, or with undefined after the time limit.
// `watch` subscribes and returns the subscriptions to drop afterwards.
function waitFor(watch, timeoutMs) {
  return new Promise((resolve) => {
    let finished = false;
    let subscriptions = [];
    const done = (value) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      subscriptions.forEach((subscription) => subscription.dispose());
      resolve(value);
    };
    const timer = setTimeout(done, timeoutMs);
    subscriptions = watch(done);
    if (finished) subscriptions.forEach((subscription) => subscription.dispose());
  });
}

async function newWindow(timeoutMs) {
  let cancel;
  // Subscribe before the command, so that the event cannot be missed.
  const opened = waitFor((done) => {
    cancel = done;
    return [vscode.window.tabGroups.onDidChangeTabGroups((event) => {
      const empty = event.opened.find((group) => group.tabs.length === 0);
      if (empty) done(empty);
    })];
  }, timeoutMs);
  try {
    await vscode.commands.executeCommand('workbench.action.newEmptyEditorWindow');
  } catch (err) {
    vscode.window.showWarningMessage(`Could not open a new window: ${err.message}`);
    cancel();
  }
  return opened;
}

let queue = Promise.resolve();

// Opens an empty window and returns its editor group, or undefined. One window at a time,
// so that two starts cannot take each other's window.
function openEmptyWindow(timeoutMs) {
  const result = queue.then(() => newWindow(timeoutMs));
  queue = result;
  return result;
}

// True once the view has reported "ready"; false if closed or too late.
async function waitForLoad(panel, timeoutMs) {
  return Boolean(await waitFor((done) => {
    panel.loaded.then(done);
    return [];
  }, timeoutMs));
}

// True once the view has loaded and is the active one; false if closed or too late.
async function waitForActive(panel, timeoutMs) {
  return Boolean(await waitFor((done) => {
    let loaded = false;
    const check = () => { if (loaded && panel.active) done(true); };
    panel.loaded.then((ok) => {
      if (!ok) return done(false);
      loaded = true;
      check();
    });
    return [panel.onDidChangeViewState(check)];
  }, timeoutMs));
}

module.exports = { openEmptyWindow, waitForActive, waitForLoad };
