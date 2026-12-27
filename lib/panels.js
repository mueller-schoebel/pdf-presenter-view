// Opens the presenter and audience views and holds the shared state.
const vscode = require('vscode');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createState, reduce } = require('./state.js');
const { html } = require('./html.js');
const { openEmptyWindow, waitForActive, waitForLoad } = require('./windows.js');

// How long each step of opening the audience window may take.
const TIMEOUT_MS = 20_000;

function openPresentation(context, pdfUri, { notes = {}, notesName, notesMissing, notesProblem } = {}, { timeoutMs = TIMEOUT_MS } = {}) {
  let shared = createState(1);
  let startedAt = Date.now();
  let presenter;
  let audience;
  let disposed = false;
  let pagesChecked = false;
  let opening = false;
  let pdf; // the bytes, read once when the first view asks

  const post = (panel, message) => panel?.webview.postMessage(message);
  const sendState = (panel) => post(panel, { type: 'state', state: shared });
  // Elapsed time instead of a timestamp: the WSL clock can differ from the Windows clock.
  const missingFile = notesMissing ? notesName : undefined;
  const sendDeck = () => post(presenter, { type: 'deck', notes, missingFile, notesProblem, elapsedMs: Date.now() - startedAt });
  const broadcast = () => [presenter, audience].forEach(sendState);

  function dispose() {
    if (disposed) return;
    disposed = true;
    pdf = undefined;
    presenter?.dispose();
    audience?.dispose();
  }

  // Both views may report: only the first one ends the presentation and tells the user.
  function fail(reason) {
    if (disposed) return;
    dispose();
    vscode.window.showErrorMessage(`Could not show ${path.basename(pdfUri.fsPath)}: ${reason}`);
  }

  // A view cannot read the file itself. An exact copy: a Node buffer may share a larger memory pool.
  async function sendPdf(panel) {
    pdf ??= fs.readFile(pdfUri.fsPath).then((bytes) => new Uint8Array(bytes).buffer);
    let data;
    try {
      data = await pdf;
    } catch (err) {
      fail(`Could not read the file (${err.code ?? err.message}).`);
      return;
    }
    if (!disposed && !panel.closed) post(panel, { type: 'pdf', data });
  }

  // Once per presentation. Lists slide numbers only, never note text.
  function checkPages(pageCount) {
    if (pagesChecked) return;
    pagesChecked = true;
    const beyond = Object.keys(notes).map((index) => Number(index) + 1).filter((n) => n > pageCount).sort((a, b) => a - b);
    if (beyond.length) {
      vscode.window.showWarningMessage(`${notesName} has notes for slides beyond the page count (${pageCount}): ${beyond.join(', ')}.`);
    }
  }

  async function handle(role, panel, message) {
    if (message.type === 'load') {
      await sendPdf(panel);
    } else if (message.type === 'ready') {
      // Also after moving to another window: always send the full state.
      shared = { ...shared, pageCount: message.pageCount };
      checkPages(message.pageCount);
      if (role === 'presenter') sendDeck();
      sendState(panel);
    } else if (message.type === 'failed') {
      fail(message.reason);
    } else if (message.type === 'scroll') {
      post(presenter, { type: 'scroll', step: message.step });
    } else if (message.type === 'end') {
      dispose();
    } else if (message.type === 'resetTimer') {
      startedAt = Date.now();
      sendDeck();
    } else if (message.type === 'reopenAudience') {
      if (!audience && !opening) await openAudience();
    } else {
      shared = reduce(shared, message);
      broadcast();
    }
  }

  function create(role, title, column) {
    const panel = vscode.window.createWebviewPanel(`pdfPresenterView.${role}`, title, column, {
      enableScripts: true,
      retainContextWhenHidden: true,
      // Only its own scripts, styles and fonts. Never the folder of the PDF, which holds the notes.
      localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')],
    });
    // Settles when the view reports "ready" (true) or is closed before that (false).
    panel.loaded = new Promise((resolve) => {
      panel.onDidDispose(() => {
        panel.closed = true;
        resolve(false);
      });
      panel.webview.onDidReceiveMessage((message) => {
        if (message.type === 'ready') resolve(true);
        return handle(role, panel, message);
      });
    });
    panel.webview.html = html(panel.webview, context.extensionUri, role);
    return panel;
  }

  // The audience view is created inside a new, empty window. No view is ever moved,
  // so the presenter view, notes included, cannot end up on the projector.
  async function openAudience() {
    opening = true;
    // The new window takes the focus, so let the presenter view load first. Without this it
    // stayed blank in 3 of 10 starts (VS Code 1.151.1, Linux, virtual display).
    const loaded = await waitForLoad(presenter, timeoutMs);
    if (!loaded && !disposed) vscode.window.showWarningMessage('The presenter view did not load in time.');
    const group = disposed ? undefined : await openEmptyWindow(timeoutMs);
    opening = false;
    if (disposed) {
      if (group) await vscode.window.tabGroups.close(group);
      return;
    }
    const panel = create('audience', 'Audience', group ? group.viewColumn : vscode.ViewColumn.Beside);
    audience = panel;
    panel.onDidDispose(() => {
      audience = undefined;
      // Nothing to warn about any more. At the end of the presentation the presenter is gone too.
      if (disposed) return;
      shared = reduce(shared, { type: 'audienceSlide', failed: false });
      sendState(presenter);
    });
    if (!group) {
      vscode.window.showWarningMessage('Could not open a new window. Please move the audience view to a new window yourself.');
      return;
    }
    // The compact command acts on the active window, so it must be the audience.
    const active = await waitForActive(panel, timeoutMs);
    if (audience !== panel) return;
    if (!active) {
      vscode.window.showWarningMessage('The audience window did not become ready and active, so it was not made compact.');
      return;
    }
    try {
      await vscode.commands.executeCommand('workbench.action.enableCompactAuxiliaryWindow');
    } catch (err) {
      vscode.window.showWarningMessage(`Compact mode not possible: ${err.message}`);
    }
  }

  // First column of the main window, even if the start comes from another window.
  presenter = create('presenter', 'Presenter', vscode.ViewColumn.One);
  presenter.onDidDispose(dispose);

  return { dispose, ready: openAudience() };
}

module.exports = { openPresentation };
