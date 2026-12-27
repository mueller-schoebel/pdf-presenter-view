// Two slides that are one image each, left half black: JPEG 2000 and JBIG2, as scans often are.
// Both images are 64x36 pixels, coded once with Pillow (OpenJPEG, libtiff group 4).
const JPX = Buffer.from('AAAADGpQICANCocKAAAAFGZ0eXBqcDIgAAAAAGpwMiAAAAAtanAyaAAAABZpaGRyAAAAJAAAAEAAAQcHAAAAAAAPY29scgEAAAAAABEAAADZanAyY/9P/1EAKQAAAAAAQAAAACQAAAAAAAAAAAAAAEAAAAAkAAAAAAAAAAAAAQcBAf9SAAwAAAABAAUEBAAB/1wA'
  + 'E0BASEhQSEhQSEhQSEhQSEhQ/2QAJQABQ3JlYXRlZCBieSBPcGVuSlBFRyB2ZXJzaW9uIDIuNS4w/5AACgAAAAAAWAAB/5PfgDAJT2BQqFDH2goACBifeL/H2hAAEC6Ek+6CFvfPwCwhbYQXd0Vfrkd838/ARDXyP9+E324KrYmjZYcr8ul/x9oMAF76xTvUJ//Z', 'base64');
const JBIG2 = Buffer.from('AAAAADAAAQAAABMAAABAAAAAJAAAAAAAAAAAAAAAAAAAASYAAQAAACYAAABAAAAAJAAAAAAAAAAAAAEmoNX/////////////////gAgAgA==', 'base64');

function buildImagesPdf() {
  const content = 'q 960 0 0 540 0 0 cm /Im Do Q';
  const stream = (head, data) => `<< ${head} /Length ${data.length} >>\nstream\n${data.toString('latin1')}\nendstream`;
  const page = (image, contents) => '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 960 540] '
    + `/Resources << /XObject << /Im ${image} 0 R >> >> /Contents ${contents} 0 R >>`;
  const image = (extra, data) => stream(`/Type /XObject /Subtype /Image /Width 64 /Height 36 ${extra}`, data);
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    page(6, 5),
    page(7, 5),
    stream('', Buffer.from(content)),
    image('/Filter /JPXDecode', JPX),
    image('/ColorSpace /DeviceGray /BitsPerComponent 1 /Filter /JBIG2Decode', JBIG2),
  ];
  let pdf = '%PDF-1.5\n';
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

module.exports = { buildImagesPdf };
