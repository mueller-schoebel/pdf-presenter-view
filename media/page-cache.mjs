// Rendered pages: only the current one and its neighbours, else memory grows a lot in 4K.
export function createPageCache(render) {
  const pages = new Map(); // index -> { variant, result }
  return {
    get(index, variant) {
      let entry = pages.get(index);
      if (entry?.variant !== variant) {
        entry = { variant, result: render(index) };
        pages.set(index, entry);
      }
      return entry.result;
    },
    keepAround(index) {
      for (const key of pages.keys()) if (Math.abs(key - index) > 1) pages.delete(key);
    },
    size: () => pages.size,
  };
}
