// Acceptance criteria of issue #4, in a real VS Code. The scenarios share one instance and run in order.
const { describe, it, before, after } = require('node:test');
const path = require('node:path');
const manifest = require('../package.json');
const { launch, ROOT } = require('./vscode.js');
const { createUi } = require('./ui.js');
const { createArtifacts } = require('./artifacts.js');
const { within } = require('./wait.js');

const version = process.env.E2E_VERSION ?? 'stable';
// Built by `make package`, which `make e2e` runs first.
const vsix = path.join(ROOT, `pdf-presenter-view-${manifest.version}.vsix`);

// One VS Code for one list of scenarios. The suites of this file run one after the other, so that
// two instances never compete for the focus.
const suite = (title, options, register) => describe(`${title} in VS Code ${version}`, () => {
  const context = {};

  before(async () => {
    context.vscode = await launch(version, options);
    context.artifacts = createArtifacts(version, context.vscode);
    try {
      await context.vscode.app.windows()[0].locator('.monaco-workbench').waitFor();
    } catch (error) {
      await context.artifacts.failure('startup');
      throw error;
    }
    context.ui = createUi(context.vscode.app);
  }, { timeout: 600_000 });

  after(() => context.vscode?.close(), { timeout: 60_000 });

  // A scenario that fails leaves screenshots and logs. Its own limit ends before the one of the
  // test runner, so that they are taken while the windows are still open.
  const scenario = (name, run) => it(name, { timeout: 180_000 }, async () => {
    try {
      await within(name, run(context), 90_000);
    } catch (error) {
      await context.artifacts?.failure(name);
      throw error;
    }
  });

  register(scenario);
});

suite('PDF Presenter View', {}, (scenario) => {
  require('./scenarios/start.js')(scenario);
  require('./scenarios/keys.js')(scenario);
  require('./scenarios/buttons.js')(scenario);
  require('./scenarios/windows.js')(scenario);
  require('./scenarios/notes.js')(scenario);
  require('./scenarios/fonts.js')(scenario);
  require('./scenarios/images.js')(scenario);
  require('./scenarios/failures.js')(scenario);
  require('./scenarios/privacy.js')(scenario);
  require('./scenarios/render.js')(scenario);
  require('./scenarios/csp.js')(scenario);
});

suite('the installed VSIX', { vsix }, require('./installed.js'));
