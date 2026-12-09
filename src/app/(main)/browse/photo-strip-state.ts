export type PhotoStripState = {
  isNearView: boolean;
  /** Photos that have loaded and decoded, or failed. The cover counts from the start. */
  readyPhotos: readonly boolean[];
  activeIndex: number;
  /** A photo the visitor asked for that is still loading. */
  targetIndex: number | null;
  /** A swipe target that just became ready, for the strip to scroll to. */
  advanceIndex: number | null;
};

export type PhotoStripAction =
  | { type: "near" }
  | { type: "point"; index: number }
  | { type: "leave" }
  | { type: "scroll"; index: number }
  | { type: "reach"; index: number }
  | { type: "cancel" }
  | { type: "ready"; index: number; isSwipe: boolean }
  | { type: "advanced" };

export function initialPhotoStripState(
  count: number,
  isEager: boolean,
): PhotoStripState {
  return {
    isNearView: isEager,
    readyPhotos: Array.from({ length: count }, (_value, index) => index === 0),
    activeIndex: 0,
    targetIndex: null,
    advanceIndex: null,
  };
}

/** How many photos, from the cover on, are ready in a row: the swipe strip ends there. */
export function readyRunLength(readyPhotos: readonly boolean[]): number {
  const firstPending = readyPhotos.indexOf(false);
  return firstPending === -1 ? readyPhotos.length : firstPending;
}

export function photoStripReducer(
  state: PhotoStripState,
  action: PhotoStripAction,
): PhotoStripState {
  switch (action.type) {
    case "near":
      return state.isNearView ? state : { ...state, isNearView: true };
    case "point":
      if (state.readyPhotos[action.index]) {
        return state.isNearView &&
          state.activeIndex === action.index &&
          state.targetIndex === null
          ? state
          : {
              ...state,
              isNearView: true,
              activeIndex: action.index,
              targetIndex: null,
            };
      }
      return state.isNearView && state.targetIndex === action.index
        ? state
        : { ...state, isNearView: true, targetIndex: action.index };
    case "leave":
      return state.activeIndex === 0 && state.targetIndex === null
        ? state
        : { ...state, activeIndex: 0, targetIndex: null };
    case "scroll":
      return state.activeIndex === action.index
        ? state
        : { ...state, activeIndex: action.index };
    case "reach":
      // A photo that decoded during the swipe is shown right away.
      return state.readyPhotos[action.index]
        ? { ...state, targetIndex: null, advanceIndex: action.index }
        : { ...state, isNearView: true, targetIndex: action.index };
    case "cancel":
      return state.targetIndex === null && state.advanceIndex === null
        ? state
        : { ...state, targetIndex: null, advanceIndex: null };
    case "ready": {
      if (state.readyPhotos[action.index]) return state;
      const readyPhotos = state.readyPhotos.map(
        (isReady, index) => isReady || index === action.index,
      );
      if (state.targetIndex !== action.index) return { ...state, readyPhotos };
      return action.isSwipe
        ? { ...state, readyPhotos, targetIndex: null, advanceIndex: action.index }
        : { ...state, readyPhotos, targetIndex: null, activeIndex: action.index };
    }
    case "advanced":
      return state.advanceIndex === null ? state : { ...state, advanceIndex: null };
  }
}

/** The photo under the pointer when the strip is split into equal side-by-side zones. */
export function photoIndexAtPointer(
  offsetX: number,
  width: number,
  count: number,
): number {
  if (width <= 0) return 0;
  const index = Math.floor((offsetX / width) * count);
  return Math.min(count - 1, Math.max(0, index));
}

/** The photo a swiped strip is resting on. */
export function photoIndexAtScroll(
  scrollLeft: number,
  width: number,
  count: number,
): number {
  if (width <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(scrollLeft / width)));
}
