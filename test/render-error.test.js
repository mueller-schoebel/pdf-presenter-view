// A slide that fails to render: the previous slide goes, and a later attempt renders again.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createState, reduce } = require('../lib/state.js');

test('a failed render is not kept in the cache, and does not remove a newer one', async () => {
  const { createPageCache } = await import('../media/page-cache.mjs');
  const jobs = [];
  const cache = createPageCache(() => new Promise((resolve, reject) => jobs.push({ resolve, reject })));
  const first = cache.get(0, 'a');
  jobs[0].reject(new Error('bad'));
  await assert.rejects(first);
  assert.equal(cache.size(), 0);
  const old = cache.get(0, 'a');
  cache.get(0, 'b');
  jobs[1].reject(new Error('bad'));
  await assert.rejects(old);
  assert.equal(cache.size(), 1);
});

// A container and a canvas that record what is on screen, and pages that fail on demand.
async function setup() {
  const { createPdfView } = await import('../media/pdf-view.mjs');
  let screen = null;
  const context = { drawImage: (buffer) => { screen = buffer.page; }, clearRect: () => { screen = null; } };
  const canvas = () => ({ style: {}, getContext() { return { ...context, canvas: this }; } });
  globalThis.document = { createElement: canvas };
  globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ addEventListener() {} }) };
  globalThis.ResizeObserver = class { observe() {} };
  const classes = new Set();
  const container = {
    clientWidth: 100, clientHeight: 100, prepend() {},
    classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) },
  };
  const bad = new Set();
  const slow = new Map();
  const doc = {
    numPages: 9,
    getPage: async (number) => {
      await slow.get(number);
      if (bad.has(number)) throw new Error('bad page');
      return {
        getViewport: () => ({ width: 10, height: 10 }),
        render: ({ canvasContext }) => { canvasContext.canvas.page = number; return { promise: Promise.resolve() }; },
      };
    },
  };
  const reports = [];
  const view = createPdfView(container, doc, undefined, (index, failed) => reports.push([index, failed]));
  return { view, bad, slow, reports, failed: () => classes.has('failed'), screen: () => screen };
}

test('a failed slide clears the previous one, and going back paints again', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { view, bad, reports, failed, screen } = await setup();
  bad.add(5);
  await view.show(0);
  assert.deepEqual([screen(), failed()], [1, false]);
  await view.show(4);
  assert.deepEqual([screen(), failed()], [null, true]);
  await view.show(4); // a pointer movement: no new attempt
  await view.show(0);
  assert.deepEqual([screen(), failed()], [1, false]);
  assert.deepEqual(reports, [[0, false], [4, true], [0, false]]);
  assert.equal(console.error.mock.callCount(), 1);
  bad.delete(5);
  await view.show(4);
  assert.deepEqual([screen(), failed()], [5, false]);
});

test('a failure of a slide that was already left changes nothing', async () => {
  const { view, bad, slow, reports, failed, screen } = await setup();
  let release;
  slow.set(5, new Promise((resolve) => { release = resolve; }));
  bad.add(5);
  const left = view.show(4);
  await view.show(0);
  release();
  await left;
  assert.deepEqual([screen(), failed(), reports], [1, false, [[0, false]]]);
});

test('the state holds which slide the audience cannot show', () => {
  const state = reduce({ ...createState(3), index: 1 }, { type: 'audienceSlide', index: 1, failed: true });
  assert.equal(state.audienceFailed, 1);
  assert.equal(reduce(state, { type: 'next' }).audienceFailed, 1);
  assert.equal(reduce(state, { type: 'audienceSlide', index: 2, failed: false }).audienceFailed, null);
});
