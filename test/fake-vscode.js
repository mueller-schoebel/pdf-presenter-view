// Ersetzt das Modul "vscode" in Tests: merkt sich Panels, Nachrichten und Befehle.
const Module = require('node:module');
const path = require('node:path');

const fake = { stuck: false, activeAtCommand: [],  panels: [], commands: [], registered: {}, warnings: [], errors: [], picks: [], files: [], choose: () => undefined, editor: undefined };

const uri = (p) => ({ fsPath: p, path: p, toString: () => `file://${p}` });

function activate(panel) {
  fake.panels.forEach((other) => { other.active = other === panel; });
}

function createPanel(viewType, title, column, options) {
  const disposeHandlers = [];
  let receive = () => {};
  const panel = {
    viewType, title, column, options, messages: [], disposed: false, active: false,
    reveal: () => { if (!fake.stuck) activate(panel); },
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
  activate(panel);
  return panel;
}

const vscode = {
  ViewColumn: { Active: -1, One: 1 },
  Uri: { file: uri, joinPath: (base, ...parts) => uri(path.join(base.fsPath, ...parts)) },
  commands: {
    registerCommand: (name, f) => { fake.registered[name] = f; return { dispose() {} }; },
    executeCommand: async (name) => {
      fake.commands.push(name);
      fake.activeAtCommand.push(fake.panels.find((p) => p.active)?.viewType);
    },
  },
  window: {
    createWebviewPanel: createPanel,
    showWarningMessage: (m) => { fake.warnings.push(m); },
    showErrorMessage: (m) => { fake.errors.push(m); },
    showOpenDialog: async () => undefined,
    showQuickPick: async (items) => { fake.picks.push(items); return fake.choose(items); },
    get activeTextEditor() { return fake.editor; },
    get tabGroups() { return { activeTabGroup: { activeTab: fake.activeTab } }; },
    onDidChangeActiveTextEditor: () => ({ dispose() {} }),
  },
  workspace: {
    findFiles: async () => fake.files.map(uri),
    asRelativePath: (u) => path.basename(u.fsPath),
    onDidSaveTextDocument: () => ({ dispose() {} }),
  },
};

const load = Module._load;
Module._load = function (request, ...rest) {
  return request === 'vscode' ? vscode : load.call(this, request, ...rest);
};

fake.reset = () => {
  for (const list of [fake.panels, fake.commands, fake.warnings, fake.errors, fake.picks, fake.files]) list.length = 0;
  fake.choose = () => undefined;
  fake.editor = undefined;
  fake.activeTab = undefined;
  fake.stuck = false;
  fake.activeAtCommand.length = 0;
};
fake.uri = uri;
module.exports = fake;
