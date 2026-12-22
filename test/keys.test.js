const { test } = require('node:test');
const assert = require('node:assert/strict');

test('Tastenbelegung und Zahleneingabe', async () => {
  const { keyToAction } = await import('../media/keys.mjs');
  assert.equal(keyToAction('PageDown', '').action.type, 'next');
  assert.equal(keyToAction('.', '').action.type, 'black');
  assert.equal(keyToAction('B', '').action.type, 'black');
  assert.equal(keyToAction('L', '').action.type, 'laser');
  assert.equal(keyToAction('Home', '').action.type, 'first');
  assert.equal(keyToAction('End', '').action.type, 'last');
  assert.deepEqual(keyToAction('2', '1'), { action: null, digits: '12' });
  assert.deepEqual(keyToAction('Enter', '12'), { action: { type: 'goto', page: 12 }, digits: '' });
  assert.equal(keyToAction('Enter', '').action.type, 'next');
  assert.equal(keyToAction('ArrowLeft', '12').digits, '');
  assert.deepEqual(keyToAction('x', '12'), { action: null, digits: '' });
});
