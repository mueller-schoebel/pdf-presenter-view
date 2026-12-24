const vscode = require('vscode');
const { openPresentation } = require('./lib/panels.js');
const { loadDeck } = require('./lib/deck.js');
const { pickDeck } = require('./lib/pick.js');

let current;

// Path of the active PDF tab (also in other viewers, which have no text editor).
function activePdfPath() {
  const file = vscode.window.tabGroups.activeTabGroup.activeTab?.input?.uri?.fsPath;
  return file?.toLowerCase().endsWith('.pdf') ? file : undefined;
}

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand('pdfPresenterView.start', async (uri) => {
      const input = uri?.fsPath ?? activePdfPath() ?? await pickDeck();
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
