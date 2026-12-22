const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createState, reduce } = require('../lib/state.js');

test('Grenzen, Sprung und erste/letzte Folie', () => {
  const s = createState(3);
  assert.equal(reduce(s, { type: 'prev' }).index, 0);
  assert.equal(reduce(reduce(s, { type: 'last' }), { type: 'next' }).index, 2);
  assert.equal(reduce(s, { type: 'goto', page: 99 }).index, 2);
  assert.equal(reduce(s, { type: 'goto', page: 2 }).index, 1);
  assert.equal(reduce(reduce(s, { type: 'last' }), { type: 'first' }).index, 0);
});

test('Schwarzbild: Weiter hebt nur das Schwarz auf', () => {
  const dunkel = reduce(createState(3), { type: 'black' });
  const danach = reduce(dunkel, { type: 'next' });
  assert.deepEqual([dunkel.black, danach.black, danach.index], [true, false, 0]);
});

test('Laser: Punkt, Spur, Loslassen und Folienwechsel', () => {
  const an = reduce(createState(3), { type: 'laser' });
  let z = reduce(an, { type: 'drawStart', pointer: { x: 0.1, y: 0.1 } });
  z = reduce(z, { type: 'pointer', pointer: { x: 0.2, y: 0.2 } });
  assert.equal(z.trail.length, 2);
  assert.equal(reduce(z, { type: 'drawEnd' }).trail, null);
  assert.equal(reduce(z, { type: 'next' }).trail, null);
  assert.equal(reduce(z, { type: 'laser' }).trail, null);
  assert.equal(reduce(createState(3), { type: 'drawStart', pointer: { x: 0, y: 0 } }).trail, null);
  for (let i = 0; i < 2100; i++) z = reduce(z, { type: 'pointer', pointer: { x: i % 2, y: 0 } });
  assert.equal(z.trail.length, 2000);
});

test('Zittern unter der Sichtbarkeitsgrenze verlaengert die Spur nicht', () => {
  let z = reduce(reduce(createState(1), { type: 'laser' }), { type: 'drawStart', pointer: { x: 0.5, y: 0.5 } });
  z = reduce(z, { type: 'pointer', pointer: { x: 0.5005, y: 0.5 } });
  assert.equal(z.trail.length, 1);
  assert.equal(z.pointer.x, 0.5005);
});
