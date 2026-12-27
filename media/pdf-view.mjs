// Draws PDF pages to fit a container; neighbouring pages are rendered ahead.
import { createPageCache } from './page-cache.mjs';

// onStatus tells after each attempt whether the slide could be drawn.
export function createPdfView(container, doc, onPaint = () => {}, onStatus = () => {}) {
  const canvas = document.createElement('canvas');
  container.prepend(canvas);
  const cache = createPageCache((index) => renderPage(index, container.clientWidth, container.clientHeight));
  let shown = 0;
  let painted = '';
  let requested = 0;

  async function renderPage(index, width, height) {
    const page = await doc.getPage(index + 1);
    const base = page.getViewport({ scale: 1 });
    const ratio = window.devicePixelRatio || 1;
    const scale = Math.min(width / base.width, height / base.height);
    const viewport = page.getViewport({ scale: scale * ratio });
    const buffer = document.createElement('canvas');
    buffer.width = Math.floor(viewport.width);
    buffer.height = Math.floor(viewport.height);
    await page.render({ canvasContext: buffer.getContext('2d'), viewport }).promise;
    return { buffer, width: base.width * scale, height: base.height * scale };
  }

  // Size and resolution are part of the key (for example after a monitor change).
  const variant = () => `${container.clientWidth}x${container.clientHeight}@${window.devicePixelRatio || 1}`;

  function draw({ buffer, width, height }) {
    canvas.width = buffer.width;
    canvas.height = buffer.height;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.getContext('2d').drawImage(buffer, 0, 0);
    onPaint();
  }

  async function show(index) {
    shown = Math.max(0, Math.min(doc.numPages - 1, index));
    const request = ++requested;
    if (!container.clientWidth || !container.clientHeight) return;
    const current = variant();
    const key = `${shown}:${current}`;
    if (key === painted) return;
    const slide = shown;
    let page;
    try {
      page = await cache.get(slide, current);
    } catch (error) {
      if (request === requested) console.error(`Slide ${slide + 1} could not be shown: ${error.message}`);
    }
    if (request !== requested) return; // the page was turned meanwhile
    painted = key; // also after a failure, so that going back paints again
    container.classList.toggle('failed', !page);
    if (page) draw(page);
    // Never leave the previous slide on screen.
    else canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    onStatus(slide, !page);
    for (const next of [shown + 1, shown - 1]) {
      // A failure here is reported when the slide is shown: it is not cached.
      if (next >= 0 && next < doc.numPages) cache.get(next, current).catch(() => {});
    }
    cache.keepAround(shown);
  }

  new ResizeObserver(() => show(shown)).observe(container);

  // Moving to a screen with another scaling often does not change the size.
  (function watchRatio() {
    window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
      .addEventListener('change', () => { show(shown); watchRatio(); }, { once: true });
  })();

  return { show, canvas };
}
