// Note of the current slide. Writes only on change, so scrolling survives pointer updates.
export function createNotesView(element) {
  let shown;
  return {
    show(index, notes) {
      const text = notes[index] ?? '';
      const key = `${index}:${text}`;
      if (key === shown) return;
      shown = key;
      element.textContent = text || 'No note for this slide.';
      element.classList.toggle('empty', !text);
      element.scrollTop = 0;
    },
  };
}
