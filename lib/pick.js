// Schnellauswahl aller Praesentationen im Workspace, neueste zuerst.
const vscode = require('vscode');
const fs = require('node:fs/promises');
const { existsSync } = require('node:fs');
const { parseDeckHead } = require('./deck.js');

const EXCLUDE = '{**/node_modules/**,04-Archive/**,00-Templates/**,**/test/**,**/.worktrees/**}';
const germanDate = (iso) => iso.replace(/^(\d{4})-(\d{2})-(\d{2}).*/, '$3.$2.$1');

async function pickDeck() {
  const files = await vscode.workspace.findFiles('**/*.md', EXCLUDE);
  const decks = (await Promise.all(files.map(async (uri) => {
    // Eine unlesbare Datei (toter Link, gerade geloescht) faellt nur selbst heraus.
    const head = parseDeckHead(await fs.readFile(uri.fsPath, 'utf8').catch(() => ''));
    return head && { ...head, uri };
  }))).filter(Boolean).sort((a, b) => b.datum.localeCompare(a.datum));

  const items = decks.map((deck) => ({
    label: deck.titel || vscode.workspace.asRelativePath(deck.uri),
    description: [deck.kunde, germanDate(deck.datum)].filter(Boolean).join(' · '),
    detail: vscode.workspace.asRelativePath(deck.uri)
      + (existsSync(deck.uri.fsPath.replace(/\.md$/, '.pdf')) ? '' : '  (PDF fehlt, erst "make doc")'),
    path: deck.uri.fsPath,
  }));
  items.push({ label: 'Andere PDF-Datei wählen …', other: true });

  const choice = await vscode.window.showQuickPick(items, {
    title: 'Präsentation starten',
    placeHolder: 'Titel oder Verein tippen',
    matchOnDescription: true,
    matchOnDetail: true,
  });
  if (!choice) return undefined;
  if (!choice.other) return choice.path;
  const picked = await vscode.window.showOpenDialog({ canSelectMany: false, filters: { PDF: ['pdf'] } });
  return picked?.[0].fsPath;
}

module.exports = { pickDeck };
