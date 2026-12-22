const vscode = require('vscode');
const { openPresentation } = require('./lib/panels.js');
const { loadDeck, parseDeckHead } = require('./lib/deck.js');
const { pickDeck } = require('./lib/pick.js');

let current;

// Pfad der offenen Datei, wenn sie eine Folien-Quelle ist.
function activeDeckPath() {
  const document = vscode.window.activeTextEditor?.document;
  if (!document?.uri.fsPath.endsWith('.md')) return undefined;
  return parseDeckHead(document.getText()) ? document.uri.fsPath : undefined;
}

// Pfad des offenen PDF-Tabs (auch in fremden Viewern, die keinen Text-Editor haben).
function activePdfPath() {
  const file = vscode.window.tabGroups.activeTabGroup.activeTab?.input?.uri?.fsPath;
  return file?.toLowerCase().endsWith('.pdf') ? file : undefined;
}

function activate(context) {
  const updateButton = () => vscode.commands.executeCommand('setContext', 'praesentieren.istPraesentation', Boolean(activeDeckPath()));
  updateButton();
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(updateButton),
    vscode.workspace.onDidSaveTextDocument(updateButton),
    vscode.commands.registerCommand('praesentieren.start', async (uri) => {
      const input = uri?.fsPath ?? activeDeckPath() ?? activePdfPath() ?? await pickDeck();
      if (!input) return;
      let deck;
      try {
        deck = await loadDeck(input);
      } catch (err) {
        vscode.window.showErrorMessage(err.message);
        return;
      }
      deck.warnings.forEach((warning) => vscode.window.showWarningMessage(warning));
      current?.dispose();
      current = openPresentation(context, vscode.Uri.file(deck.pdfPath), deck);
      await current.ready;
    }),
  );
}

function deactivate() {
  current?.dispose();
}

module.exports = { activate, deactivate };
