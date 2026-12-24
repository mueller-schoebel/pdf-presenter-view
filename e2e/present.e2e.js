// Acceptance criteria of issue #4, in a real VS Code. The scenarios share one instance and run in order.
const { describe, it, before, after } = require('node:test');
const { launch } = require('./vscode.js');
const { createUi } = require('./ui.js');
const { createArtifacts } = require('./artifacts.js');
const { waitUntil } = require('./wait.js');

const version = process.env.E2E_VERSION ?? 'stable';

describe(`PDF Presenter View in VS Code ${version}`, () => {
  const context = {};

  before(async () => {
    context.vscode = await launch(version);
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

  // A scenario that fails leaves screenshots and logs.
  const scenario = (name, run) => it(name, { timeout: 120_000 }, async () => {
    try {
      await run(context);
    } catch (error) {
      await context.artifacts?.failure(name);
      throw error;
    }
  });

  require('./scenarios/start.js')(scenario);
  require('./scenarios/keys.js')(scenario);
  require('./scenarios/windows.js')(scenario);
  require('./scenarios/notes.js')(scenario);
});
