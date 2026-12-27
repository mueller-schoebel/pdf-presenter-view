// The end-to-end fixtures fail in pdf.js the way real broken and protected files do.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildBrokenPdf, buildLockedPdf } = require('../e2e/bad-pdf.js');

for (const [build, name] of [[buildBrokenPdf, 'InvalidPDFException'], [buildLockedPdf, 'PasswordException']]) {
  test(`pdf.js rejects the fixture with ${name}`, async () => {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    await assert.rejects(pdfjs.getDocument({ data: new Uint8Array(build()) }).promise, { name });
  });
}
