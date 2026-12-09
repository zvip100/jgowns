import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

import { PhotoStrip } from "@/app/(main)/browse/PhotoStrip";

type Element = ReactElement<Record<string, unknown>>;
type Strip = {
  scrollLeft: number;
  clientWidth: number;
  scrollWidth: number;
  overflowX: "hidden" | "auto";
  top: number;
  scrollTo: ReturnType<typeof vi.fn>;
  getBoundingClientRect: () => { top: number; bottom: number };
};

const PHOTOS = ["a.webp", "b.webp", "c.webp"];

function makeStrip(layout: "hover" | "swipe", overrides: Partial<Strip> = {}): Strip {
  const strip: Strip = {
    scrollLeft: 0,
    clientWidth: 300,
    scrollWidth: 300,
    overflowX: layout === "hover" ? "hidden" : "auto",
    top: 0,
    scrollTo: vi.fn(),
    getBoundingClientRect: () => ({ top: strip.top, bottom: strip.top + 400 }),
    ...overrides,
  };
  return strip;
}

type Rendered = {
  root: Element;
  rail: Element;
  slides: string[];
  images: Element[];
  bars: Element[];
  text: string;
};

function render(strip: Strip | null, isEager = false): Rendered {
  beginRender();
  const tree = expand(
    React,
    React.createElement(PhotoStrip, { imageUrls: PHOTOS, blurDataUrls: [], title: "Ivory Gown", isEager }),
  );
  harness.refs[0].current = strip;
  const rail = findAll(React, tree, (props) => typeof props.onScroll === "function")[0];
  return {
    root: findAll(React, tree, (props) => props["data-slot"] === "card-photos")[0],
    rail,
    slides: (rail.props.children as Element[]).map((slide) => String(slide.props.className)),
    images: findAll(React, tree, (_props, type) => type === "img"),
    bars: findAll(React, tree, (props) => typeof props.className === "string" && props.className.includes("h-0.75")),
    text: textOf(React, tree),
  };
}

function pointer(root: Element, name: string, clientX: number, options: { pointerType?: string; isStill?: boolean } = {}): void {
  const send = (x: number): void =>
    (root.props[name] as (event: unknown) => void)({
      pointerType: options.pointerType ?? "mouse",
      clientX: x,
      clientY: 50,
      currentTarget: { getBoundingClientRect: () => ({ left: 100, width: 300 }) },
    });
  if (name === "onPointerMove") send(options.isStill ? clientX : clientX - 1);
  send(clientX);
}

function touchStart(rail: Element): void {
  (rail.props.onTouchStart as (event: unknown) => void)({ touches: [{ clientX: 200, clientY: 200 }] });
}

function touchEnd(rail: Element, deltaX: number, deltaY = 0): void {
  (rail.props.onTouchEnd as (event: unknown) => void)({
    changedTouches: [{ clientX: 200 + deltaX, clientY: 200 + deltaY }],
  });
}

function swipe(rail: Element, deltaX: number, deltaY = 0): void {
  touchStart(rail);
  touchEnd(rail, deltaX, deltaY);
}

function ready(images: Element[], index: number, outcome: "onLoad" | "onError" = "onLoad"): void {
  (images[index].props[outcome] as () => void)();
}

const activeBar = (bars: Element[]): number =>
  bars.findIndex((bar) => String(bar.props.className).includes("bg-white"));
const fillingBar = (bars: Element[]): number =>
  bars.findIndex((bar) => findAll(React, bar.props.children as Element, (props) => props.className === "photo-fill").length > 0);
const isSwipeHidden = (slide: string): boolean => slide.includes("hidden can-hover:block");

describe("PhotoStrip", () => {
  const observers: {
    callback: (entries: { isIntersecting: boolean }[]) => void;
    options: unknown;
    disconnect: ReturnType<typeof vi.fn>;
    observe: ReturnType<typeof vi.fn>;
  }[] = [];

  beforeEach(() => {
    resetHarness();
    observers.length = 0;
    vi.stubGlobal("getComputedStyle", (element: Strip) => ({ overflowX: element.overflowX }));
    vi.stubGlobal("window", { innerHeight: 800 });
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        disconnect = vi.fn();
        observe = vi.fn();
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void, options: unknown) {
          observers.push({ callback, options, disconnect: this.disconnect, observe: this.observe });
        }
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders only the cover, lazily, until the card nears the screen", () => {
    const { images, bars, slides } = render(makeStrip("hover"));
    expect(images.map((i) => i.props.src)).toEqual(["a.webp"]);
    expect(images[0].props.alt).toBe("Ivory Gown");
    expect(images[0].props.loading).toBeUndefined();
    expect(bars).toHaveLength(3);
    expect(activeBar(bars)).toBe(0);
    expect(slides.map(isSwipeHidden)).toEqual([false, true, true]);
  });

  it("puts every photo of an eager card in the HTML, extras at low priority", () => {
    const { images } = render(makeStrip("hover"), true);
    expect(images.map((i) => i.props.src)).toEqual(PHOTOS);
    expect(images[0].props).toMatchObject({ loading: "eager" });
    expect(images[0].props.fetchPriority).toBeUndefined();
    expect(images.slice(1).map((i) => [i.props.loading, i.props.fetchPriority, i.props.alt])).toEqual([
      ["eager", "low", ""],
      ["eager", "low", ""],
    ]);
  });

  it("treats a failed photo as settled, so nothing waits on it", () => {
    const strip = makeStrip("swipe");
    swipe(render(strip, true).rail, -60);
    const waiting = render(strip, true);
    expect(fillingBar(waiting.bars)).toBe(1);
    ready(waiting.images, 1, "onError");
    const after = render(strip, true);
    expect(fillingBar(after.bars)).toBe(-1);
    expect(after.slides.map(isSwipeHidden)).toEqual([false, false, true]);
  });

  it("starts loading the other photos when the card nears the screen", () => {
    const strip = makeStrip("hover");
    render(strip);
    const cleanups = runEffects();
    expect(observers).toHaveLength(1);
    expect(observers[0].observe).toHaveBeenCalledWith(strip);
    expect(observers[0].options).toEqual({ rootMargin: "400px 0px 800px 0px" });

    observers[0].callback([{ isIntersecting: false }]);
    expect(render(makeStrip("hover")).images).toHaveLength(1);
    observers[0].callback([{ isIntersecting: true }]);
    expect(render(makeStrip("hover")).images).toHaveLength(3);

    cleanups.forEach((cleanup) => cleanup());
    expect(observers[0].disconnect).toHaveBeenCalled();
  });

  it("stops watching once the card is near", () => {
    render(makeStrip("hover"), true);
    runEffects();
    expect(observers).toHaveLength(0);
  });

  it("holds the current photo and fills the bar until the hovered one is ready", () => {
    const strip = makeStrip("hover");
    pointer(render(strip, true).root, "onPointerMove", 380);
    const waiting = render(strip, true);
    expect(activeBar(waiting.bars)).toBe(0);
    expect(fillingBar(waiting.bars)).toBe(2);
    expect(waiting.slides[2]).toContain("can-hover:opacity-0");

    ready(waiting.images, 2);
    const shown = render(strip, true);
    expect(activeBar(shown.bars)).toBe(2);
    expect(fillingBar(shown.bars)).toBe(-1);
    expect(shown.slides[2]).not.toContain("can-hover:opacity-0");
  });

  it("flips at once to a hovered photo that is already ready", () => {
    const strip = makeStrip("hover");
    ready(render(strip, true).images, 1);
    pointer(render(strip, true).root, "onPointerMove", 250);
    const after = render(strip, true);
    expect(activeBar(after.bars)).toBe(1);
    expect(fillingBar(after.bars)).toBe(-1);
  });

  it("ignores pointer events with no movement, like a card scrolled under a resting cursor", () => {
    const strip = makeStrip("hover");
    pointer(render(strip, true).root, "onPointerMove", 380, { isStill: true });
    const after = render(strip, true);
    expect(activeBar(after.bars)).toBe(0);
    expect(fillingBar(after.bars)).toBe(-1);
  });

  it("returns to the cover when the cursor leaves", () => {
    const strip = makeStrip("hover");
    pointer(render(strip, true).root, "onPointerMove", 380);
    pointer(render(strip, true).root, "onPointerLeave", 0);
    const after = render(strip, true);
    expect(activeBar(after.bars)).toBe(0);
    expect(fillingBar(after.bars)).toBe(-1);
  });

  it("ignores touch pointers in the hover layout", () => {
    const strip = makeStrip("hover");
    pointer(render(strip).root, "onPointerMove", 380, { pointerType: "touch" });
    const after = render(strip);
    expect(after.images).toHaveLength(1);
    expect(fillingBar(after.bars)).toBe(-1);
  });

  it("lets scrolling own the index in the swipe layout, even with a mouse attached", () => {
    const strip = makeStrip("swipe", { scrollWidth: 600 });
    ready(render(strip, true).images, 1);
    pointer(render(strip, true).root, "onPointerMove", 380);
    expect(fillingBar(render(strip, true).bars)).toBe(-1);

    strip.scrollLeft = 300;
    (render(strip, true).rail.props.onScroll as () => void)();
    expect(activeBar(render(strip, true).bars)).toBe(1);

    pointer(render(strip, true).root, "onPointerLeave", 0);
    expect(activeBar(render(strip, true).bars)).toBe(1);
  });

  it("ends the swipe strip at the last ready photo", () => {
    const strip = makeStrip("swipe");
    const first = render(strip, true);
    ready(first.images, 2);
    expect(render(strip, true).slides.map(isSwipeHidden)).toEqual([false, true, true]);
    ready(render(strip, true).images, 1);
    expect(render(strip, true).slides.map(isSwipeHidden)).toEqual([false, false, false]);
  });

  it("fills the next bar on a swipe past the edge, then advances once it is ready", () => {
    const strip = makeStrip("swipe");
    swipe(render(strip, true).rail, -60);
    const waiting = render(strip, true);
    expect(fillingBar(waiting.bars)).toBe(1);
    expect(activeBar(waiting.bars)).toBe(0);

    ready(waiting.images, 1);
    render(strip, true);
    runEffects();
    expect(strip.scrollTo).toHaveBeenCalledWith({ left: 300, behavior: "smooth" });
    const after = render(strip, true);
    expect(fillingBar(after.bars)).toBe(-1);
    runEffects();
    expect(strip.scrollTo).toHaveBeenCalledTimes(1);
  });

  it("does not advance a card that left the screen while its photo loaded", () => {
    const strip = makeStrip("swipe");
    swipe(render(strip, true).rail, -60);
    strip.top = -900;
    ready(render(strip, true).images, 1);
    render(strip, true);
    runEffects();
    expect(strip.scrollTo).not.toHaveBeenCalled();
    expect(fillingBar(render(strip, true).bars)).toBe(-1);
  });

  it("ignores short, vertical and mid-strip swipes", () => {
    const strip = makeStrip("swipe", { scrollWidth: 600 });
    ready(render(strip, true).images, 1);
    swipe(render(strip, true).rail, -60);
    expect(fillingBar(render(strip, true).bars)).toBe(-1);

    strip.scrollLeft = 300;
    swipe(render(strip, true).rail, -10);
    swipe(render(strip, true).rail, -40, 80);
    expect(fillingBar(render(strip, true).bars)).toBe(-1);

    swipe(render(strip, true).rail, -60);
    expect(fillingBar(render(strip, true).bars)).toBe(2);
  });

  it("ignores swipes in the hover layout and once every photo is shown", () => {
    const hover = makeStrip("hover");
    swipe(render(hover, true).rail, -60);
    expect(fillingBar(render(hover, true).bars)).toBe(-1);

    resetHarness();
    const strip = makeStrip("swipe", { scrollLeft: 600, scrollWidth: 900 });
    const first = render(strip, true);
    ready(first.images, 1);
    ready(render(strip, true).images, 2);
    swipe(render(strip, true).rail, -60);
    expect(fillingBar(render(strip, true).bars)).toBe(-1);
  });

  it("drops the request when the visitor swipes back, even from the cover", () => {
    const strip = makeStrip("swipe");
    swipe(render(strip, true).rail, -60);
    expect(fillingBar(render(strip, true).bars)).toBe(1);
    swipe(render(strip, true).rail, 60);
    const after = render(strip, true);
    expect(fillingBar(after.bars)).toBe(-1);

    ready(after.images, 1);
    render(strip, true);
    runEffects();
    expect(strip.scrollTo).not.toHaveBeenCalled();
  });

  it("asks for the photo that was next when the swipe began, even if it decoded mid-swipe", () => {
    const strip = makeStrip("swipe");
    touchStart(render(strip, true).rail);
    ready(render(strip, true).images, 1);
    touchEnd(render(strip, true).rail, -60);
    const after = render(strip, true);
    expect(fillingBar(after.bars)).toBe(-1);
    runEffects();
    expect(strip.scrollTo).toHaveBeenCalledWith({ left: 300, behavior: "smooth" });
  });

  it("never advances under a finger that is back on the strip", () => {
    const strip = makeStrip("swipe");
    swipe(render(strip, true).rail, -60);
    touchStart(render(strip, true).rail);
    ready(render(strip, true).images, 1);
    render(strip, true);
    runEffects();
    expect(strip.scrollTo).not.toHaveBeenCalled();
    expect(fillingBar(render(strip, true).bars)).toBe(-1);
  });

  it("advances again after a cancelled touch", () => {
    const strip = makeStrip("swipe");
    swipe(render(strip, true).rail, -60);
    const rail = render(strip, true).rail;
    touchStart(rail);
    (rail.props.onTouchCancel as () => void)();
    ready(render(strip, true).images, 1);
    render(strip, true);
    runEffects();
    expect(strip.scrollTo).toHaveBeenCalledTimes(1);
  });

  it("jumps instead of sliding for visitors who prefer reduced motion", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(prefers-reduced-motion: reduce)" }));
    const strip = makeStrip("swipe");
    swipe(render(strip, true).rail, -60);
    ready(render(strip, true).images, 1);
    render(strip, true);
    runEffects();
    expect(strip.scrollTo).toHaveBeenCalledWith({ left: 300, behavior: "instant" });
  });

  it("drops a pending request when the page is hidden, so it never advances on return", () => {
    const strip = makeStrip("swipe");
    render(strip, true);
    const cleanups = runEffects();
    swipe(render(strip, true).rail, -60);
    expect(fillingBar(render(strip, true).bars)).toBe(1);

    cleanups.forEach((cleanup) => cleanup());
    ready(render(strip, true).images, 1);
    render(strip, true);
    runEffects();
    expect(strip.scrollTo).not.toHaveBeenCalled();
    expect(fillingBar(render(strip, true).bars)).toBe(-1);
  });

  it("tells screen readers how many photos there are", () => {
    expect(render(makeStrip("hover")).text).toContain("3 photos");
  });

  it("matches the bars to the strip when a kept-alive page is shown again", () => {
    const strip = makeStrip("swipe", { scrollWidth: 900 });
    const first = render(strip, true);
    ready(first.images, 1);
    ready(render(strip, true).images, 2);
    strip.scrollLeft = 600;
    render(strip, true);
    runEffects();
    expect(activeBar(render(strip, true).bars)).toBe(2);
  });

  it("does nothing without a mounted strip", () => {
    const { root, rail, images } = render(null, true);
    pointer(root, "onPointerMove", 380);
    pointer(root, "onPointerLeave", 0);
    (rail.props.onScroll as () => void)();
    swipe(rail, -60);
    ready(images, 1);
    runEffects();
    const after = render(null, true);
    expect(activeBar(after.bars)).toBe(0);
    expect(fillingBar(after.bars)).toBe(-1);
  });

  it("keys slides by position, so a repeated photo keeps its own slide", () => {
    const slides = render(makeStrip("hover")).rail.props.children as Element[];
    expect(slides.map((slide) => slide.key)).toEqual(["0", "1", "2"]);
  });

  it("keeps the swipe strip out of the tab order inside the card link", () => {
    expect(render(makeStrip("swipe")).rail.props.tabIndex).toBe(-1);
  });
});
