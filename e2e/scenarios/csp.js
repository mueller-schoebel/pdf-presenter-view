// The views enforce their content security policy: no inline script, no request to another host.
const assert = require('node:assert/strict');
const { within } = require('../wait.js');

// Tries both inside a view and returns the directives the browser reports as violated.
function violate(frame) {
  return within('break the policy', frame.evaluate(async () => {
    const violated = new Set();
    const note = (event) => violated.add(event.effectiveDirective);
    document.addEventListener('securitypolicyviolation', note);
    const script = document.createElement('script');
    script.textContent = 'document.body.dataset.injected = "yes"';
    document.body.append(script);
    await fetch('https://example.invalid/').catch(() => {});
    while (violated.size < 2) await new Promise((resolve) => requestAnimationFrame(resolve));
    document.removeEventListener('securitypolicyviolation', note);
    script.remove();
    return { violated: [...violated].sort(), injected: document.body.dataset.injected ?? 'no' };
  }), 10_000);
}

module.exports = (scenario) => {
  scenario('the views block an inline script and a request to another host', async ({ ui }) => {
    await ui.startWithF5();
    await ui.presenting();
    for (const role of ['presenter', 'audience']) {
      const { frame } = await ui.view(role);
      assert.deepEqual(await violate(frame), { violated: ['connect-src', 'script-src-elem'], injected: 'no' }, role);
    }
    await ui.press('presenter', 'Escape');
    await ui.ended();
  });
};
