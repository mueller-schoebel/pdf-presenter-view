// Opens the presenter and audience views and holds the shared state.
const vscode = require('vscode');
const crypto = require('node:crypto');
const path = require('node:path');
const { createState, reduce } = require('./state.js');

// Both window commands act on the active editor or window, which is only right
// a short moment after the previous step.
const WINDOW_DELAY_MS = 500;
const wait = (ms = WINDOW_DELAY_MS) => new Promise((resolve) => setTimeout(resolve, ms));

// The window commands hit whatever is active. Otherwise the presenter, notes included,
// could end up on the projector.
async function activate(panel) {
  for (let attempt = 0; attempt < 10 && !panel.active; attempt++) {
    panel.reveal();
    await wait(100);
  }
  return panel.active;
}

const BODY = {
  audience: '<div id="current" class="slide"></div>',
  presenter: `<div id="progress"></div>
<main>
  <div id="current" class="slide"></div>
  <div id="notes"></div>
</main>
<aside>
  <div class="status"><span id="timer">00:00</span><span id="counter"></span></div>
  <h2>Next</h2>
  <div class="next-box"><div id="next" class="slide"></div><p id="end" hidden>End of presentation</p></div>
  <nav>
    <button data-type="prev">Back</button>
    <button data-type="next" class="primary">Next</button>
    <button data-type="black" aria-pressed="false">Black screen (B)</button>
    <button data-type="laser" aria-pressed="false">Laser pointer (L)</button>
    <button data-type="resetTimer">Reset timer</button>
    <button data-type="reopenAudience">Open audience window</button>
  </nav>
</aside>`,
};

function html(webview, extensionUri, role, pdfUri) {
  const asset = (...parts) => webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', ...parts));
  const nonce = crypto.randomBytes(16).toString('base64');
  const src = webview.cspSource;
  const attr = (value) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${src} 'nonce-${nonce}'; style-src ${src}; connect-src ${src}; font-src ${src} data:; img-src ${src} data:">
<link rel="stylesheet" href="${asset('style.css')}">
</head>
<body class="${role}" data-pdf="${attr(webview.asWebviewUri(pdfUri))}">
${BODY[role]}
<script type="module" nonce="${nonce}" src="${asset(`${role}.mjs`)}"></script>
</body>
</html>`;
}

function openPresentation(context, pdfUri, { notes = {}, notesName } = {}) {
  let shared = createState(1);
  let startedAt = Date.now();
  let presenter;
  let audience;
  let disposed = false;
  let pagesChecked = false;

  const post = (panel, message) => panel?.webview.postMessage(message);
  const sendState = (panel) => post(panel, { type: 'state', state: shared });
  // Elapsed time instead of a timestamp: the WSL clock can differ from the Windows clock.
  const sendDeck = () => post(presenter, { type: 'deck', notes, elapsedMs: Date.now() - startedAt });
  const broadcast = () => [presenter, audience].forEach(sendState);

  function dispose() {
    if (disposed) return;
    disposed = true;
    presenter?.dispose();
    audience?.dispose();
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

  async function handle(role, message) {
    const panel = role === 'presenter' ? presenter : audience;
    if (message.type === 'ready') {
      // Also after moving to another window: always send the full state.
      shared = { ...shared, pageCount: message.pageCount };
      checkPages(message.pageCount);
      if (role === 'presenter') sendDeck();
      sendState(panel);
    } else if (message.type === 'end') {
      dispose();
    } else if (message.type === 'resetTimer') {
      startedAt = Date.now();
      sendDeck();
    } else if (message.type === 'reopenAudience') {
      if (!audience) await openAudience();
    } else {
      shared = reduce(shared, message);
      broadcast();
    }
  }

  function create(role, title, column) {
    const panel = vscode.window.createWebviewPanel(`pdfPresenterView.${role}`, title, column, {
      enableScripts: true,
      retainContextWhenHidden: true,
      localResourceRoots: [context.extensionUri, vscode.Uri.file(path.dirname(pdfUri.fsPath))],
    });
    panel.webview.onDidReceiveMessage((message) => handle(role, message));
    panel.webview.html = html(panel.webview, context.extensionUri, role, pdfUri);
    return panel;
  }

  async function openAudience() {
    const panel = create('audience', 'Audience', vscode.ViewColumn.Active);
    audience = panel;
    panel.onDidDispose(() => { audience = undefined; });
    const ready = async () => {
      await wait();
      if (audience !== panel) return false;
      if (await activate(panel)) return audience === panel;
      vscode.window.showWarningMessage('The audience window is not active. Please move it to a new window yourself.');
      return false;
    };
    if (!await ready()) return;
    await vscode.commands.executeCommand('workbench.action.moveEditorToNewWindow');
    if (!await ready()) return;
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
