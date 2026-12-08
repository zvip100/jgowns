import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { beginRender, expand, findAll, harness, resetHarness, runEffects, textOf } from "./support/react-hook-harness";

import type { ReactElement } from "react";

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  const { mockReact } = await import("./support/react-hook-harness");
  return mockReact(actual);
});
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => React.createElement("img", props),
}));

import {
  PhotoStrip,
  photoIndexAtPointer,
  photoIndexAtScroll,
} from "@/app/(main)/browse/PhotoStrip";

type Element = ReactElement<Record<string, unknown>>;
type Strip = { scrollLeft: number; clientWidth: number; scrollWidth: number };

const PHOTOS = ["a.webp", "b.webp", "c.webp"];
const TOUCH_STRIP: Strip = { scrollLeft: 0, clientWidth: 300, scrollWidth: 900 };
const HOVER_STRIP: Strip = { scrollLeft: 0, clientWidth: 300, scrollWidth: 300 };

type Rendered = {
  root: Element;
  rail: Element;
  images: Element[];
  bars: string[];
  hiddenPhotos: boolean[];
  text: string;
};

function render(strip: Strip | null): Rendered {
  beginRender();
  const tree = expand(
    React,
    React.createElement(PhotoStrip, { imageUrls: PHOTOS, blurDataUrls: [], title: "Ivory Gown" }),
  );
  harness.refs[0].current = strip;
  const classes = (match: (className: string) => boolean): string[] =>
    findAll(React, tree, (props) => typeof props.className === "string" && match(props.className)).map(
      (element) => String(element.props.className),
    );
  return {
    root: findAll(React, tree, (props) => props["data-slot"] === "card-photos")[0],
    rail: findAll(React, tree, (props) => typeof props.onScroll === "function")[0],
    images: findAll(React, tree, (_props, type) => type === "img"),
    bars: classes((c) => c.includes("h-0.75")),
    hiddenPhotos: classes((c) => c.includes("snap-start")).map(
      (c) => c.includes("can-hover:opacity-0") && c.includes("can-hover:pointer-events-none"),
    ),
    text: textOf(React, tree),
  };
}

function pointer(root: Element, name: string, clientX: number, pointerType = "mouse"): void {
  (root.props[name] as (event: unknown) => void)({
    pointerType,
    clientX,
    currentTarget: { getBoundingClientRect: () => ({ left: 100, width: 300 }) },
  });
}

const activeBar = (bars: string[]): number => bars.findIndex((c) => c.includes("bg-white"));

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

describe("PhotoStrip", () => {
  beforeEach(resetHarness);

  it("loads only the cover, hides later photos and draws one bar per photo at rest", () => {
    const { images, bars, hiddenPhotos } = render(HOVER_STRIP);
    expect(images.map((i) => i.props.src)).toEqual(["a.webp"]);
    expect(images[0].props.alt).toBe("Ivory Gown");
    expect(bars).toHaveLength(3);
    expect(activeBar(bars)).toBe(0);
    expect(hiddenPhotos).toEqual([false, true, true]);
  });

  it("loads the rest on the first hover and follows the cursor", () => {
    pointer(render(HOVER_STRIP).root, "onPointerEnter", 250);
    const second = render(HOVER_STRIP);
    expect(second.images.map((i) => i.props.src)).toEqual(PHOTOS);
    expect(second.images.slice(1).map((i) => i.props.alt)).toEqual(["", ""]);
    expect(activeBar(second.bars)).toBe(1);
    expect(second.hiddenPhotos).toEqual([false, false, true]);

    pointer(second.root, "onPointerMove", 380);
    const third = render(HOVER_STRIP);
    expect(activeBar(third.bars)).toBe(2);
    expect(third.hiddenPhotos).toEqual([false, true, false]);
  });

  it("tells screen readers how many photos there are", () => {
    expect(render(HOVER_STRIP).text).toContain("3 photos");
  });

  it("loads the photo a swipe reached before the page became interactive", () => {
    const swiped = { ...TOUCH_STRIP, scrollLeft: 300 };
    render(swiped);
    runEffects();
    const after = render(swiped);
    expect(activeBar(after.bars)).toBe(1);
    expect(after.images).toHaveLength(3);
  });

  it("loads nothing extra when the strip is still on the cover", () => {
    render(TOUCH_STRIP);
    runEffects();
    expect(render(TOUCH_STRIP).images).toHaveLength(1);
  });

  it("returns to the cover when the cursor leaves", () => {
    pointer(render(HOVER_STRIP).root, "onPointerMove", 380);
    pointer(render(HOVER_STRIP).root, "onPointerLeave", 0);
    expect(activeBar(render(HOVER_STRIP).bars)).toBe(0);
  });

  it("ignores touch pointers", () => {
    pointer(render(HOVER_STRIP).root, "onPointerMove", 380, "touch");
    const after = render(HOVER_STRIP);
    expect(after.images).toHaveLength(1);
    expect(activeBar(after.bars)).toBe(0);
  });

  it("lets scrolling own the index in the swipe layout, even with a mouse attached", () => {
    pointer(render(TOUCH_STRIP).root, "onPointerMove", 380);
    expect(activeBar(render(TOUCH_STRIP).bars)).toBe(0);

    const swiped = { ...TOUCH_STRIP, scrollLeft: 300 };
    (render(swiped).rail.props.onScroll as () => void)();
    const after = render(swiped);
    expect(activeBar(after.bars)).toBe(1);
    expect(after.images).toHaveLength(3);

    pointer(after.root, "onPointerLeave", 0);
    expect(activeBar(render(swiped).bars)).toBe(1);
  });

  it("matches the bars to the strip when a kept-alive page is shown again", () => {
    pointer(render(HOVER_STRIP).root, "onPointerMove", 380);
    render(HOVER_STRIP);
    runEffects();
    expect(activeBar(render(HOVER_STRIP).bars)).toBe(0);

    const swiped = { ...TOUCH_STRIP, scrollLeft: 600 };
    render(swiped);
    runEffects();
    expect(activeBar(render(swiped).bars)).toBe(2);
  });

  it("does nothing without a mounted strip", () => {
    const { root, rail } = render(null);
    pointer(root, "onPointerMove", 380);
    pointer(root, "onPointerLeave", 0);
    (rail.props.onScroll as () => void)();
    runEffects();
    expect(activeBar(render(null).bars)).toBe(0);
  });

  it("keys slides by position, so a repeated photo keeps its own slide", () => {
    const slides = render(HOVER_STRIP).rail.props.children as Element[];
    expect(slides.map((slide) => slide.key)).toEqual(["0", "1", "2"]);
  });

  it("keeps the swipe strip out of the tab order inside the card link", () => {
    expect(render(TOUCH_STRIP).rail.props.tabIndex).toBe(-1);
  });
});
