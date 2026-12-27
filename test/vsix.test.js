// What the package holds and says about itself.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const manifest = require('../package.json');

const OWN = [
  'CHANGELOG.md', 'LICENSE', 'README.md', 'THIRD_PARTY_NOTICES.md', 'package.json', 'images/icon.png',
  'extension.js', 'lib/deck.js', 'lib/html.js', 'lib/notes.js', 'lib/panels.js', 'lib/pick.js', 'lib/state.js', 'lib/windows.js',
  'media/audience.mjs', 'media/common.mjs', 'media/failure.mjs', 'media/keys.mjs', 'media/laser.mjs', 'media/load-pdf.mjs', 'media/notes-view.mjs',
  'media/page-cache.mjs', 'media/pdf-view.mjs', 'media/presenter.mjs', 'media/receive-pdf.mjs', 'media/style.css',
  'media/vendor/pdf.min.mjs', 'media/vendor/pdf.worker.min.mjs',
  // Image decoders in JavaScript: the content security policy of the views forbids WebAssembly.
  'media/vendor/wasm/jbig2_nowasm_fallback.js', 'media/vendor/wasm/openjpeg_nowasm_fallback.js',
];
const DATA = ['cmaps', 'standard_fonts'];

test('the VSIX holds exactly what runs or must ship', () => {
  const data = DATA.flatMap((dir) => fs.readdirSync(`node_modules/pdfjs-dist/${dir}`).map((file) => `media/vendor/${dir}/${file}`));
  const listed = execFileSync(process.execPath, ['node_modules/@vscode/vsce/vsce', 'ls', '--no-dependencies'], { encoding: 'utf8' })
    .split(/\r?\n/).filter(Boolean).map((file) => file.replaceAll('\\', '/'));
  assert.deepEqual(listed.sort(), [...OWN, ...data].sort());
});

test('the notices hold the full license texts of the shipped code and data', () => {
  const text = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').trim();
  const notices = text('THIRD_PARTY_NOTICES.md');
  // Every license file of the package, but for the parts that are not shipped here.
  const licenses = ['cmaps', 'standard_fonts', 'wasm'].flatMap((dir) => fs.readdirSync(`node_modules/pdfjs-dist/${dir}`)
    .filter((file) => file.startsWith('LICENSE') && !file.includes('QUICKJS')).map((file) => `${dir}/${file}`));
  assert.ok(licenses.length >= 9, licenses.join(', '));
  for (const file of ['LICENSE', ...licenses]) {
    assert.ok(notices.includes(text(`node_modules/pdfjs-dist/${file}`)), file);
  }
  // Compiled into the pdf.js bundles, which carry no license text of their own.
  for (const holder of ['Denis Pushkarev', 'Universite catholique de Louvain', 'Brotli Authors']) assert.ok(notices.includes(holder), holder);
});

test('the manifest has what the Marketplace page needs', () => {
  const png = fs.readFileSync(manifest.icon);
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.ok(png.readUInt32BE(16) >= 128 && png.readUInt32BE(16) === png.readUInt32BE(20), 'square, at least 128 pixels');
  assert.ok(manifest.categories.length > 0);
  assert.ok(manifest.keywords.length > 0 && manifest.keywords.length <= 30);
  assert.equal(manifest.capabilities.untrustedWorkspaces.supported, true);
});

test('virtual workspaces are declared as unsupported, with a reason', () => {
  const { supported, description } = manifest.capabilities.virtualWorkspaces;
  assert.equal(supported, false);
  assert.match(description, /files on disk/);
});

test('README images exist, and the changelog names this version', () => {
  const images = [...fs.readFileSync('README.md', 'utf8').matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((match) => match[1]);
  assert.ok(images.length >= 2, 'screenshots');
  for (const image of images) assert.ok(fs.existsSync(image), image);
  assert.ok(fs.readFileSync('CHANGELOG.md', 'utf8').includes(`## ${manifest.version}`));
});
