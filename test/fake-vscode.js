// Replaces the "vscode" module in tests and records panels, messages and commands.
const Module = require('node:module');
const path = require('node:path');

// autoReady: each webview reports "ready" on its own, as a loaded one does.
// failing: roles whose view cannot load the PDF and reports "failed" instead.
// inactive: a new audience panel is not active. noWindow: the window command opens nothing.
const fake = { autoReady: true, failing: [], pageCount: 100, inactive: false, noWindow: false, groups: [], closed: [], panels: [], commands: [], registered: {}, warnings: [], errors: [], picks: [], files: [], globs: [], choose: () => undefined };

const uri = (p) => ({ fsPath: p, path: p, toString: () => `file://${p}` });

const tabListeners = new Set();

function activate(panel) {
  for (const other of fake.panels) {
    if (other.active === (other === panel)) continue;
    other.active = other === panel;
    other.viewStateListeners.forEach((f) => f({ webviewPanel: other }));
  }
}

// An event like the ones of VS Code: subscribing returns a disposable.
const event = (set) => (f) => {
  set.add(f);
  return { dispose: () => set.delete(f) };
};

function openGroup() {
  const group = { viewColumn: 2 + fake.groups.length, tabs: [] };
  fake.groups.push(group);
  setImmediate(() => tabListeners.forEach((f) => f({ opened: [group], closed: [], changed: [] })));
}

function createPanel(viewType, title, column, options) {
  const disposeHandlers = [];
  let receive = () => {};
  const viewStateListeners = new Set();
  const panel = {
    viewType, title, column, options, messages: [], disposed: false, active: false, viewStateListeners,
    onDidChangeViewState: event(viewStateListeners),
    reveal: () => activate(panel),
    webview: {
      html: '',
      cspSource: 'vscode-resource:',
      asWebviewUri: (u) => uri(`/webview${u.fsPath}`),
      postMessage: (m) => { panel.messages.push(structuredClone(m)); },
      onDidReceiveMessage: (f) => { receive = f; },
    },
    send: (m) => receive(m),
    onDidDispose: (f) => { disposeHandlers.push(f); },
    dispose: () => {
      if (panel.disposed) return;
      panel.disposed = true;
      disposeHandlers.forEach((f) => f());
    },
  };
  fake.panels.push(panel);
  const audience = viewType.endsWith('audience');
  if (!(audience && fake.inactive)) activate(panel);
  const failed = fake.failing.some((role) => viewType.endsWith(role));
  const report = failed ? { type: 'failed', reason: 'bad PDF' } : { type: 'ready', pageCount: fake.pageCount };
  if (fake.autoReady) setImmediate(() => receive(report));
  return panel;
}

const vscode = {
  ViewColumn: { Active: -1, Beside: -2, One: 1 },
  Uri: { file: uri, joinPath: (base, ...parts) => uri(path.join(base.fsPath, ...parts)) },
  commands: {
    registerCommand: (name, f) => { fake.registered[name] = f; return { dispose() {} }; },
    executeCommand: async (name) => {
      fake.commands.push(name);
      if (name === 'workbench.action.newEmptyEditorWindow' && !fake.noWindow) openGroup();
    },
  },
  window: {
    createWebviewPanel: createPanel,
    showWarningMessage: (m) => { fake.warnings.push(m); },
    showErrorMessage: (m) => { fake.errors.push(m); },
    showOpenDialog: async () => undefined,
    showQuickPick: async (items) => { fake.picks.push(items); return fake.choose(items); },
    get tabGroups() {
      return {
        activeTabGroup: { activeTab: fake.activeTab },
        onDidChangeTabGroups: event(tabListeners),
        close: async (group) => { fake.closed.push(group); },
      };
    },
  },
  workspace: {
    findFiles: async (...glob) => { fake.globs.push(glob); return fake.files.map(uri); },
    asRelativePath: (u) => path.basename(u.fsPath),
  },
};

const load = Module._load;
Module._load = function (request, ...rest) {
  return request === 'vscode' ? vscode : load.call(this, request, ...rest);
};

fake.reset = () => {
  for (const list of [fake.panels, fake.commands, fake.warnings, fake.errors, fake.picks, fake.files, fake.globs, fake.groups, fake.closed]) list.length = 0;
  fake.choose = () => undefined;
  fake.activeTab = undefined;
  Object.assign(fake, { autoReady: true, failing: [], pageCount: 100, inactive: false, noWindow: false });
  tabListeners.clear();
};
fake.uri = uri;
module.exports = fake;
