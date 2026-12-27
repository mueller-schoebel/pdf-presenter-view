// A one-page PDF of a chosen size. The page content comes after the padding,
// so a view that gets only part of the file cannot draw it.
function buildBigPdf(megabytes) {
  const content = '0 0 0 rg 240 135 480 270 re f';
  const padding = Buffer.alloc(megabytes * 1024 * 1024, 'x');
  const bodies = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 960 540] /Contents 5 0 R >>',
    [`<< /Length ${padding.length} >>\nstream\n`, padding, '\nendstream'],
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  const chunks = [Buffer.from('%PDF-1.4\n')];
  let length = chunks[0].length;
  const add = (part) => {
    const chunk = Buffer.from(part);
    chunks.push(chunk);
    length += chunk.length;
  };
  const offsets = bodies.map((body, i) => {
    const offset = length;
    [`${i + 1} 0 obj\n`, ...[body].flat(), '\nendobj\n'].forEach(add);
    return offset;
  });
  const xref = length;
  add(`xref\n0 ${bodies.length + 1}\n0000000000 65535 f \n`);
  add(offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join(''));
  add(`trailer\n<< /Size ${bodies.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return Buffer.concat(chunks);
}

module.exports = { buildBigPdf };
