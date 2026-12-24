// Writes demo/demo.pdf: three 16:9 slides in Helvetica, no dependencies, same bytes every run.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const WIDTH = 960;
const HEIGHT = 540;
const NAVY = '0.08 0.11 0.18';
const TEAL = '0.37 0.85 0.80';
const WHITE = '0.96 0.97 0.98';
const GRAY = '0.62 0.67 0.76';

const rect = (color, x, y, w, h) => `${color} rg ${x} ${y} ${w} ${h} re f`;
const text = (font, size, color, x, y, value) =>
  `BT /${font} ${size} Tf ${color} rg ${x} ${y} Td (${value.replace(/[\\()]/g, '\\$&')}) Tj ET`;
const bullets = (lines) => lines.flatMap((line, i) => [
  rect(TEAL, 80, 318 - i * 70, 10, 10),
  text('F1', 28, WHITE, 112, 314 - i * 70, line),
]);
const heading = (title) => [text('F2', 46, WHITE, 80, 420, title), rect(TEAL, 80, 392, 90, 6)];

const SLIDES = [
  [
    rect(TEAL, 80, 372, 90, 6),
    text('F2', 58, WHITE, 80, 290, 'PDF Presenter View'),
    text('F1', 28, GRAY, 80, 236, 'Present PDF slides from VS Code'),
    text('F1', 18, GRAY, 80, 70, 'Demo deck'),
  ],
  [
    ...heading('Two windows'),
    ...bullets([
      'You see your notes, the next slide and a timer',
      'The audience sees only the slide',
      'Press B for a black screen, L for the laser pointer',
    ]),
  ],
  [
    ...heading('Your own notes'),
    ...bullets([
      'Put talk.notes.md next to talk.pdf',
      'Start a section with "# Slide 1"',
      'Write plain text below it',
    ]),
  ],
];

export function buildPdf() {
  const font = (name) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const firstPage = 5;
  const pages = SLIDES.map((_, i) => firstPage + i * 2);
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pages.map((n) => `${n} 0 R`).join(' ')}] /Count ${pages.length} >>`,
    font('Helvetica'),
    font('Helvetica-Bold'),
    ...SLIDES.flatMap((slide, i) => {
      const stream = [rect(NAVY, 0, 0, WIDTH, HEIGHT), ...slide].join('\n');
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDTH} ${HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pages[i] + 1} 0 R >>`,
        `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
      ];
    }),
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const offset = Buffer.byteLength(pdf);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL('../demo/demo.pdf', import.meta.url), buildPdf());
}
