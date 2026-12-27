// Note of the current slide. Writes only on change, so scrolling survives pointer updates.
export function createNotesView(element) {
  let shown;
  return {
    show(index, notes, missingFile) {
      const text = notes[index] ?? '';
      const hint = missingFile ? `No file ${missingFile}.` : 'No note for this slide.';
      const key = `${index}:${text || hint}`;
      if (key === shown) return;
      shown = key;
      element.textContent = text || hint;
      element.classList.toggle('empty', !text);
      element.scrollTop = 0;
    },
  };
}
