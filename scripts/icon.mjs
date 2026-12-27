// Writes images/icon.png: a slide with a play mark on a dark tile. No dependencies.
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const SIZE = 256;
const SAMPLES = 4; // per pixel and direction, for smooth edges

const rounded = (x, y, left, top, width, height, radius) => {
  const dx = Math.max(left + radius - x, x - (left + width - radius), 0);
  const dy = Math.max(top + radius - y, y - (top + height - radius), 0);
  return x >= left && x <= left + width && y >= top && y <= top + height && Math.hypot(dx, dy) <= radius;
};
// Triangle pointing right.
const play = (x, y) => x >= 108 && x <= 164 && Math.abs(y - 110) <= (164 - x) * 0.6;

// Top layer first. Colors as in the demo deck.
function color(x, y) {
  if (play(x, y)) return [21, 28, 46, 255];
  if (rounded(x, y, 44, 56, 168, 108, 10)) return [245, 247, 250, 255];
  if (rounded(x, y, 88, 190, 80, 12, 6)) return [94, 217, 204, 255];
  if (rounded(x, y, 0, 0, SIZE, SIZE, 44)) return [21, 28, 46, 255];
  return [0, 0, 0, 0];
}

function pixel(px, py) {
  const sum = [0, 0, 0, 0];
  for (let i = 0; i < SAMPLES * SAMPLES; i++) {
    const [r, g, b, a] = color(px + ((i % SAMPLES) + 0.5) / SAMPLES, py + (Math.floor(i / SAMPLES) + 0.5) / SAMPLES);
    [r * a, g * a, b * a, a].forEach((value, channel) => { sum[channel] += value; });
  }
  const alpha = sum[3];
  return [...sum.slice(0, 3).map((value) => (alpha ? Math.round(value / alpha) : 0)), Math.round(alpha / SAMPLES ** 2)];
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

const rows = [];
for (let y = 0; y < SIZE; y++) {
  rows.push(0); // no filter
  for (let x = 0; x < SIZE; x++) rows.push(...pixel(x, y));
}
const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE, 0);
header.writeUInt32BE(SIZE, 4);
header.set([8, 6], 8); // 8 bit RGBA

writeFileSync(new URL('../images/icon.png', import.meta.url), Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', header),
  chunk('IDAT', deflateSync(Buffer.from(rows), { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]));
