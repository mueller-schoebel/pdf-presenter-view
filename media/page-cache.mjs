// Gerenderte Seiten: nur die aktuelle und ihre Nachbarn, sonst waechst der Speicher in 4K stark.
export function createPageCache(render) {
  const pages = new Map(); // Index -> { variant, result }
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
