// Quick pick of all PDF files in the workspace, newest first.
const vscode = require('vscode');
const fs = require('node:fs/promises');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { notesPathOf } = require('./deck.js');

async function pickDeck() {
  const uris = await vscode.workspace.findFiles('**/*.{pdf,PDF}', '**/node_modules/**');
  const files = await Promise.all(uris.map(async (uri) => {
    // An unreadable entry (dead link, just deleted) only drops itself.
    const stat = await fs.stat(uri.fsPath).catch(() => null);
    return stat && { uri, modified: stat.mtimeMs };
  }));

  const items = files.filter(Boolean).sort((a, b) => b.modified - a.modified).map(({ uri }) => ({
    label: path.basename(uri.fsPath),
    description: existsSync(notesPathOf(uri.fsPath)) ? '$(note) notes' : '',
    detail: vscode.workspace.asRelativePath(uri),
    path: uri.fsPath,
  }));
  items.push({ label: 'Choose another PDF file…', other: true });

  const choice = await vscode.window.showQuickPick(items, {
    title: 'Start Presentation',
    placeHolder: 'Type a file name',
    matchOnDetail: true,
  });
  if (!choice) return undefined;
  if (!choice.other) return choice.path;
  const picked = await vscode.window.showOpenDialog({ canSelectMany: false, filters: { PDF: ['pdf', 'PDF'] } });
  return picked?.[0].fsPath;
}

module.exports = { pickDeck };
