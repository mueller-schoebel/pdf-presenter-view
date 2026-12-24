// The end-to-end run must not open windows on the desktop of whoever starts it.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { displayPlan, assertHidden, ozoneArgs } = require('../e2e/display.js');

const desktop = { DISPLAY: ':0', WAYLAND_DISPLAY: 'wayland-0', XDG_SESSION_TYPE: 'wayland', ELECTRON_OZONE_PLATFORM_HINT: 'auto', PATH: '/bin' };

test('on Linux it uses a virtual display, also when there is a real one', () => {
  const plan = displayPlan({ platform: 'linux', env: desktop, hasXvfb: true });
  assert.deepEqual(plan.command, ['xvfb-run', '-a']);
  assert.deepEqual(plan.env, { PATH: '/bin', E2E_VIRTUAL: '1' });
  assert.deepEqual(ozoneArgs('linux', plan.env), ['--ozone-platform=x11']);
});

test('a virtual display that the caller already provides is used as it is', () => {
  const plan = displayPlan({ platform: 'linux', env: { ...desktop, DISPLAY: ':99', E2E_VIRTUAL: '1' }, hasXvfb: false });
  assert.deepEqual(plan.command, []);
  assert.deepEqual(plan.env, { DISPLAY: ':99', PATH: '/bin', E2E_VIRTUAL: '1' });
});

test('without a virtual display it fails and says what to install, never using the desktop', () => {
  assert.throws(() => displayPlan({ platform: 'linux', env: desktop, hasXvfb: false }), /install xvfb: sudo apt-get install xvfb/);
});

test('windows are shown only with E2E_SHOW=1', () => {
  const plan = displayPlan({ platform: 'linux', env: { ...desktop, E2E_SHOW: '1' }, hasXvfb: false });
  assert.deepEqual(plan.command, []);
  assert.equal(plan.env.DISPLAY, ':0');
  assert.throws(() => displayPlan({ platform: 'linux', env: { E2E_SHOW: '1' }, hasXvfb: true }), /no display/);
});

test('VS Code refuses to start on a Linux desktop outside the runner', () => {
  assert.throws(() => assertHidden('linux', desktop), /make e2e/);
  assertHidden('linux', { E2E_VIRTUAL: '1' });
  assertHidden('linux', { E2E_SHOW: '1' });
});

test('macOS and Windows have no virtual display and run as they are', () => {
  for (const platform of ['darwin', 'win32']) {
    assert.deepEqual(displayPlan({ platform, env: { A: '1' }, hasXvfb: false }), { command: [], env: { A: '1' } });
    assert.deepEqual(ozoneArgs(platform, {}), []);
    assertHidden(platform, {});
  }
});
