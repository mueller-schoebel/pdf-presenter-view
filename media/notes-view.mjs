// Notiz zur aktuellen Folie. Schreibt nur bei Aenderung, damit die Scrollposition beim Zeigen bleibt.
export function createNotesView(element) {
  let shown;
  return {
    show(index, notes) {
      const text = notes[index] ?? '';
      const key = `${index}:${text}`;
      if (key === shown) return;
      shown = key;
      element.textContent = text || 'Keine Notiz zu dieser Folie.';
      element.classList.toggle('empty', !text);
      element.scrollTop = 0;
    },
  };
}
