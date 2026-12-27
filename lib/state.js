// Shared state of the presentation. reduce has no side effects.
const MAX_TRAIL = 2000;
const MIN_STEP = 0.002; // share of the slide width; below it the trail does not grow

function extend(trail, point) {
  const last = trail.at(-1);
  if (Math.hypot(point.x - last.x, point.y - last.y) < MIN_STEP) return trail;
  return [...trail, point].slice(-MAX_TRAIL);
}

function createState(pageCount) {
  return { index: 0, pageCount, black: false, laser: false, pointer: null, trail: null, audienceFailed: null };
}

function goTo(state, index) {
  const clamped = Math.max(0, Math.min(state.pageCount - 1, index));
  return { ...state, index: clamped, black: false, pointer: null, trail: null };
}

function reduce(state, action) {
  switch (action.type) {
    case 'next':
    case 'prev':
      // On a black screen the first input only brings the slide back.
      if (state.black) return { ...state, black: false };
      return goTo(state, state.index + (action.type === 'next' ? 1 : -1));
    case 'first': return goTo(state, 0);
    case 'last': return goTo(state, state.pageCount - 1);
    case 'goto': return goTo(state, action.page - 1);
    case 'black': return { ...state, black: !state.black };
    case 'laser': return { ...state, laser: !state.laser, pointer: null, trail: null };
    case 'pointer': {
      if (!state.laser) return state;
      const trail = state.trail && action.pointer ? extend(state.trail, action.pointer) : state.trail;
      return { ...state, pointer: action.pointer, trail };
    }
    case 'drawStart':
      return state.laser ? { ...state, pointer: action.pointer, trail: [action.pointer] } : state;
    case 'drawEnd': return { ...state, trail: null };
    case 'audienceSlide': return { ...state, audienceFailed: action.failed ? action.index : null };
    default: return state;
  }
}

module.exports = { createState, reduce };
