const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createState, reduce } = require('../lib/state.js');

test('limits, jump and first/last slide', () => {
  const s = createState(3);
  assert.equal(reduce(s, { type: 'prev' }).index, 0);
  assert.equal(reduce(reduce(s, { type: 'last' }), { type: 'next' }).index, 2);
  assert.equal(reduce(s, { type: 'goto', page: 99 }).index, 2);
  assert.equal(reduce(s, { type: 'goto', page: 2 }).index, 1);
  assert.equal(reduce(reduce(s, { type: 'last' }), { type: 'first' }).index, 0);
});

test('black screen: next only removes the black', () => {
  const dark = reduce(createState(3), { type: 'black' });
  const after = reduce(dark, { type: 'next' });
  assert.deepEqual([dark.black, after.black, after.index], [true, false, 0]);
});

test('laser: dot, trail, release and slide change', () => {
  const on = reduce(createState(3), { type: 'laser' });
  let next = reduce(on, { type: 'drawStart', pointer: { x: 0.1, y: 0.1 } });
  next = reduce(next, { type: 'pointer', pointer: { x: 0.2, y: 0.2 } });
  assert.equal(next.trail.length, 2);
  assert.equal(reduce(next, { type: 'drawEnd' }).trail, null);
  assert.equal(reduce(next, { type: 'next' }).trail, null);
  assert.equal(reduce(next, { type: 'laser' }).trail, null);
  assert.equal(reduce(createState(3), { type: 'drawStart', pointer: { x: 0, y: 0 } }).trail, null);
  for (let i = 0; i < 2100; i++) next = reduce(next, { type: 'pointer', pointer: { x: i % 2, y: 0 } });
  assert.equal(next.trail.length, 2000);
});

test('jitter below the visible limit does not extend the trail', () => {
  let next = reduce(reduce(createState(1), { type: 'laser' }), { type: 'drawStart', pointer: { x: 0.5, y: 0.5 } });
  next = reduce(next, { type: 'pointer', pointer: { x: 0.5005, y: 0.5 } });
  assert.equal(next.trail.length, 1);
  assert.equal(next.pointer.x, 0.5005);
});
