// Rendered pages: only the current one and its neighbours, else memory grows a lot in 4K.
export function createPageCache(render) {
  const pages = new Map(); // index -> { variant, result }
  return {
    get(index, variant) {
      let entry = pages.get(index);
      if (entry?.variant !== variant) {
        const added = { variant, result: render(index) };
        // A failed page is tried again next time. A newer render of the page stays.
        added.result.catch(() => { if (pages.get(index) === added) pages.delete(index); });
        pages.set(index, added);
        entry = added;
      }
      return entry.result;
    },
    keepAround(index) {
      for (const key of pages.keys()) if (Math.abs(key - index) > 1) pages.delete(key);
    },
    size: () => pages.size,
  };
}
