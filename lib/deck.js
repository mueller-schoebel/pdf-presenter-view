// Findet PDF, Quelle und Notizen-Datei einer Praesentation und prueft, ob sie zusammenpassen.
const fs = require('node:fs/promises');
const { createHash } = require('node:crypto');

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const readOptional = (file, encoding) => fs.readFile(file, encoding).catch((err) => {
  if (err.code === 'ENOENT') return null;
  throw err;
});

// Kopfdaten einer Folien-Quelle, sonst null.
function parseDeckHead(text) {
  const head = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  if (!head) return null;
  const field = (name) => head.match(new RegExp(`^${name}:[ \\t]*(.*?)[ \\t\\r]*$`, 'm'))?.[1].replace(/^(["'])(.*)\1$/, '$2') ?? '';
  if (field('doctyp') !== 'praesentation') return null;
  return { titel: field('titel'), kunde: field('kunde'), datum: field('datum') };
}

async function loadDeck(inputPath) {
  const base = inputPath.replace(/\.(md|pdf)$/i, '');
  const pdfPath = /\.pdf$/i.test(inputPath) ? inputPath : `${base}.pdf`;
  const pdf = await readOptional(pdfPath);
  if (!pdf) throw new Error(`Kein PDF gefunden: ${pdfPath}. Erst mit "make doc" rendern.`);

  const result = { pdfPath, notes: [], warnings: [] };
  const raw = await readOptional(`${base}.notizen.json`, 'utf8');
  if (raw === null) return result;

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    data = null;
  }
  if (data?.version !== 1 || !Array.isArray(data.seiten)) {
    result.warnings.push('Die Notizen-Datei ist nicht lesbar. Neu rendern mit "make doc".');
    return result;
  }
  if (data.pdfSha256 !== sha256(pdf)) {
    result.warnings.push('Die Notizen passen nicht zu diesem PDF und werden nicht angezeigt. Neu rendern mit "make doc".');
    return result;
  }
  const source = await readOptional(`${base}.md`, 'utf8');
  if (source !== null && sha256(source.replace(/\r\n/g, '\n')) !== data.quelleSha256) {
    result.warnings.push('Die Folien-Datei wurde nach dem Rendern geändert. Für den neuen Stand "make doc" ausführen.');
  }
  result.notes = data.seiten.map(String);
  return result;
}

module.exports = { loadDeck, parseDeckHead };
