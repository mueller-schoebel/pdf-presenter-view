// Laserpointer mit fluechtiger Spur. Positionen sind 0..1 relativ zur gezeichneten Folie.
const NS = 'http://www.w3.org/2000/svg';
const clamp = (value) => Math.max(0, Math.min(1, value));

export function attachLaser(element, send, win = window) {
  const layer = win.document.createElementNS(NS, 'svg');
  const trail = win.document.createElementNS(NS, 'polyline');
  const dot = win.document.createElementNS(NS, 'circle');
  layer.setAttribute('class', 'laser-layer');
  dot.setAttribute('r', '9');
  layer.append(trail, dot);
  element.append(layer);

  let state = { laser: false, pointer: null, trail: null };
  let drawing = false;
  let pending = null;
  let scheduled = false;

  const canvas = () => element.querySelector('canvas');
  const position = (event) => {
    const box = canvas().getBoundingClientRect();
    return { x: clamp((event.clientX - box.left) / box.width), y: clamp((event.clientY - box.top) / box.height) };
  };

  // Hoechstens eine Bewegung je Bild senden.
  function queue(event) {
    pending = position(event);
    if (scheduled) return;
    scheduled = true;
    win.requestAnimationFrame(() => {
      scheduled = false;
      if (pending) send({ type: 'pointer', pointer: pending });
      pending = null;
    });
  }

  function end() {
    if (!drawing) return;
    drawing = false;
    pending = null;
    send({ type: 'drawEnd' });
  }

  element.addEventListener('pointerdown', (event) => {
    if (!state.laser || event.button !== 0) return;
    drawing = true;
    element.setPointerCapture(event.pointerId);
    send({ type: 'drawStart', pointer: position(event) });
  });
  element.addEventListener('pointermove', (event) => {
    if (!state.laser) return;
    if (drawing && !(event.buttons & 1)) end(); // Loslassen ging verloren
    queue(event);
  });
  element.addEventListener('pointerleave', () => {
    if (!state.laser || drawing) return;
    pending = null;
    send({ type: 'pointer', pointer: null });
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) element.addEventListener(name, end);
  win.addEventListener('blur', end);

  function render(next) {
    state = next;
    element.classList.toggle('laser', state.laser);
    const slide = canvas();
    const visible = Boolean(slide && state.laser && state.pointer && !state.black);
    layer.style.display = visible ? 'block' : 'none';
    if (!visible) return;
    const { width, height } = slide.getBoundingClientRect();
    Object.assign(layer.style, { left: `${slide.offsetLeft}px`, top: `${slide.offsetTop}px`, width: `${width}px`, height: `${height}px` });
    layer.setAttribute('viewBox', `0 0 ${width} ${height}`);
    trail.setAttribute('points', (state.trail ?? []).map((p) => `${p.x * width},${p.y * height}`).join(' '));
    dot.setAttribute('cx', state.pointer.x * width);
    dot.setAttribute('cy', state.pointer.y * height);
  }

  return { render };
}
