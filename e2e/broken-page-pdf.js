// Three slides with a black box each. The second one is broken: its page tree points at a number.
function buildBrokenPagePdf() {
  const content = '0 0 0 rg 240 135 480 270 re f';
  const page = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 960 540] /Contents 6 0 R >>';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R 5 0 R] /Count 3 >>',
    page,
    // A node of its own, so that pdf.js can still count the pages and reach the third.
    '<< /Type /Pages /Parent 2 0 R /Kids [7 0 R] /Count 1 >>',
    page,
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '42',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

module.exports = { buildBrokenPagePdf };
