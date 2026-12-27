// Where the windows of the end-to-end run appear. On Linux: on a virtual display, never on the
// desktop, unless E2E_SHOW=1 asks for it. E2E_VIRTUAL=1 says that DISPLAY is already a virtual one.
const DESKTOP = ['WAYLAND_DISPLAY', 'XDG_SESSION_TYPE', 'ELECTRON_OZONE_PLATFORM_HINT'];

function displayPlan({ platform, env, hasXvfb }) {
  if (platform !== 'linux') return { command: [], env: { ...env } };
  if (env.E2E_SHOW === '1') {
    if (!env.DISPLAY && !env.WAYLAND_DISPLAY) throw new Error('E2E_SHOW=1 is set, but there is no display.');
    return { command: [], env: { ...env } };
  }
  const hidden = Object.fromEntries(Object.entries(env).filter(([key]) => !DESKTOP.includes(key)));
  if (env.E2E_VIRTUAL === '1' && env.DISPLAY) return { command: [], env: hidden };
  if (!hasXvfb) {
    throw new Error('No virtual display, install xvfb: sudo apt-get install xvfb\n'
      + 'To watch the run on your desktop instead, set E2E_SHOW=1.');
  }
  delete hidden.DISPLAY;
  return { command: ['xvfb-run', '-a'], env: { ...hidden, E2E_VIRTUAL: '1' } };
}

// A second guard for direct starts of the test file.
function assertHidden(platform, env) {
  if (platform !== 'linux' || env.E2E_VIRTUAL === '1' || env.E2E_SHOW === '1') return;
  throw new Error('Refusing to open windows on the desktop. Use "make e2e", or set E2E_SHOW=1.');
}

// Electron must not pick Wayland: the virtual display is an X server.
const ozoneArgs = (platform, env) => (platform === 'linux' && env.E2E_SHOW !== '1' ? ['--ozone-platform=x11'] : []);

module.exports = { displayPlan, assertHidden, ozoneArgs };
