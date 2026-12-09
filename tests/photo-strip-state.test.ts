import { describe, expect, it } from "vitest";

import {
  initialPhotoStripState,
  photoIndexAtPointer,
  photoIndexAtScroll,
  photoStripReducer,
  readyRunLength,
} from "@/app/(main)/browse/photo-strip-state";

import type { PhotoStripState } from "@/app/(main)/browse/photo-strip-state";

const STATE: PhotoStripState = initialPhotoStripState(3, false);

describe("photoIndexAtPointer", () => {
  it("splits the width into equal zones", () => {
    expect([0, 99, 100, 199, 200, 299].map((x) => photoIndexAtPointer(x, 300, 3))).toEqual([0, 0, 1, 1, 2, 2]);
  });

  it("stays in range at and past the edges", () => {
    expect(photoIndexAtPointer(-20, 300, 3)).toBe(0);
    expect(photoIndexAtPointer(300, 300, 3)).toBe(2);
    expect(photoIndexAtPointer(999, 300, 3)).toBe(2);
  });

  it("falls back to the cover before the strip has a width", () => {
    expect(photoIndexAtPointer(50, 0, 3)).toBe(0);
  });
});

describe("photoIndexAtScroll", () => {
  it("rounds to the nearest photo", () => {
    expect([0, 149, 151, 300, 460].map((x) => photoIndexAtScroll(x, 300, 3))).toEqual([0, 0, 1, 1, 2]);
  });

  it("stays in range during overscroll", () => {
    expect(photoIndexAtScroll(-40, 300, 3)).toBe(0);
    expect(photoIndexAtScroll(1200, 300, 3)).toBe(2);
  });

  it("falls back to the cover while hidden", () => {
    expect(photoIndexAtScroll(300, 0, 3)).toBe(0);
  });
});

describe("readyRunLength", () => {
  it("counts ready photos from the cover up to the first one still loading", () => {
    expect(readyRunLength([true, false, false])).toBe(1);
    expect(readyRunLength([true, true, false])).toBe(2);
    expect(readyRunLength([true, false, true])).toBe(1);
    expect(readyRunLength([true, true, true])).toBe(3);
  });
});

describe("initialPhotoStripState", () => {
  it("starts on a ready cover with nothing requested", () => {
    expect(initialPhotoStripState(3, false)).toEqual({
      isNearView: false,
      readyPhotos: [true, false, false],
      activeIndex: 0,
      targetIndex: null,
      advanceIndex: null,
    });
  });

  it("counts an eager card as near the screen from the start", () => {
    expect(initialPhotoStripState(2, true).isNearView).toBe(true);
  });
});

describe("photoStripReducer", () => {
  const withReady = (readyPhotos: boolean[], extra: Partial<PhotoStripState> = {}): PhotoStripState => ({
    ...STATE,
    isNearView: true,
    readyPhotos,
    ...extra,
  });

  it("marks the card near once and keeps the same state after", () => {
    const near = photoStripReducer(STATE, { type: "near" });
    expect(near.isNearView).toBe(true);
    expect(photoStripReducer(near, { type: "near" })).toBe(near);
  });

  it("shows a pointed-at photo that is ready", () => {
    const state = photoStripReducer(withReady([true, true, false], { targetIndex: 2 }), { type: "point", index: 1 });
    expect(state).toMatchObject({ activeIndex: 1, targetIndex: null });
  });

  it("keeps the current photo and requests one that is still loading", () => {
    const state = photoStripReducer(STATE, { type: "point", index: 2 });
    expect(state).toMatchObject({ isNearView: true, activeIndex: 0, targetIndex: 2 });
  });

  it("returns the same state for a repeated point", () => {
    const shown = photoStripReducer(withReady([true, true, false]), { type: "point", index: 1 });
    expect(photoStripReducer(shown, { type: "point", index: 1 })).toBe(shown);
    const requested = photoStripReducer(STATE, { type: "point", index: 2 });
    expect(photoStripReducer(requested, { type: "point", index: 2 })).toBe(requested);
  });

  it("returns to the cover and drops the request on leave", () => {
    const state = photoStripReducer(withReady([true, true, false], { activeIndex: 1, targetIndex: 2 }), { type: "leave" });
    expect(state).toMatchObject({ activeIndex: 0, targetIndex: null });
    expect(photoStripReducer(state, { type: "leave" })).toBe(state);
  });

  it("follows the scroll position without touching the request", () => {
    const atEdge = withReady([true, true, false], { activeIndex: 1, targetIndex: 2 });
    expect(photoStripReducer(atEdge, { type: "scroll", index: 1 })).toBe(atEdge);
    expect(photoStripReducer(atEdge, { type: "scroll", index: 0 })).toMatchObject({ activeIndex: 0, targetIndex: 2 });
  });

  it("requests the next photo on a swipe past the edge", () => {
    expect(photoStripReducer(STATE, { type: "reach", index: 1 })).toMatchObject({ isNearView: true, targetIndex: 1 });
  });

  it("advances straight to a photo that decoded during the swipe", () => {
    const loaded = withReady([true, true, false], { targetIndex: 2 });
    expect(photoStripReducer(loaded, { type: "reach", index: 1 })).toMatchObject({ targetIndex: null, advanceIndex: 1 });
  });

  it("drops a pending request and advance on cancel", () => {
    const state = photoStripReducer(withReady([true, false, false], { targetIndex: 1, advanceIndex: 2 }), { type: "cancel" });
    expect(state).toMatchObject({ targetIndex: null, advanceIndex: null });
    expect(photoStripReducer(state, { type: "cancel" })).toBe(state);
  });

  it("records a ready photo without moving when nobody asked for it", () => {
    const state = photoStripReducer(STATE, { type: "ready", index: 2, isSwipe: false });
    expect(state).toMatchObject({ readyPhotos: [true, false, true], activeIndex: 0, targetIndex: null });
    expect(photoStripReducer(state, { type: "ready", index: 2, isSwipe: false })).toBe(state);
  });

  it("shows a requested photo once ready under the cursor", () => {
    const state = photoStripReducer({ ...STATE, targetIndex: 1 }, { type: "ready", index: 1, isSwipe: false });
    expect(state).toMatchObject({ activeIndex: 1, targetIndex: null, advanceIndex: null });
  });

  it("asks the swipe strip to advance to a requested photo once ready", () => {
    const state = photoStripReducer({ ...STATE, targetIndex: 1 }, { type: "ready", index: 1, isSwipe: true });
    expect(state).toMatchObject({ activeIndex: 0, targetIndex: null, advanceIndex: 1 });
    const done = photoStripReducer(state, { type: "advanced" });
    expect(done.advanceIndex).toBeNull();
    expect(photoStripReducer(done, { type: "advanced" })).toBe(done);
  });
});
