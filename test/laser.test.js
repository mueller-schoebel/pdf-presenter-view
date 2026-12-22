const { test } = require('node:test');
const assert = require('node:assert/strict');

function target() {
  const handlers = {};
  return {
    addEventListener: (name, f) => { (handlers[name] ??= []).push(f); },
    fire: (name, event = {}) => (handlers[name] ?? []).forEach((f) => f(event)),
  };
}
const svg = () => ({ setAttribute() {}, append() {}, style: {}, classList: { toggle() {} } });

async function setup() {
  const { attachLaser } = await import('../media/laser.mjs');
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), offsetLeft: 0, offsetTop: 0 };
  const element = { ...target(), querySelector: () => canvas, append() {}, setPointerCapture() {}, classList: { toggle() {} } };
  const win = { ...target(), requestAnimationFrame: (f) => f(), document: { createElementNS: svg } };
  const sent = [];
  const laser = attachLaser(element, (a) => sent.push(a), win);
  laser.render({ laser: true, black: false, pointer: null, trail: null });
  const down = () => element.fire('pointerdown', { button: 0, pointerId: 1, clientX: 50, clientY: 25 });
  return { element, win, sent, down };
}
const ends = (sent) => sent.filter((a) => a.type === 'drawEnd').length;

test('Druecken sendet relative Position', async () => {
  const { sent, down } = await setup();
  down();
  assert.deepEqual(sent, [{ type: 'drawStart', pointer: { x: 0.5, y: 0.25 } }]);
});

for (const [where, name] of [['element', 'pointerup'], ['element', 'pointercancel'], ['element', 'lostpointercapture'], ['win', 'blur']]) {
  test(`${name} beendet die Spur genau einmal`, async () => {
    const env = await setup();
    env.down();
    env[where].fire(name);
    env.element.fire('lostpointercapture');
    assert.equal(ends(env.sent), 1);
  });
}

test('Bewegung ohne gedrueckte Taste beendet die Spur, wenn das Loslassen verloren ging', async () => {
  const env = await setup();
  env.down();
  env.element.fire('pointermove', { buttons: 0, clientX: 60, clientY: 30 });
  assert.equal(ends(env.sent), 1);
});
