"use client";

import { useEffect, useReducer, useRef } from "react";

import { HIDDEN_SCROLLBAR_CLASS } from "@/lib/styles";
import { cn } from "@/lib/utils";

import { GownCardImage } from "./GownCardImage";
import {
  initialPhotoStripState,
  photoIndexAtPointer,
  photoIndexAtScroll,
  photoStripReducer,
  readyRunLength,
} from "./photo-strip-state";
import { PhotoStripBars } from "./PhotoStripBars";

import type { PointerEvent, TouchEvent } from "react";

type PhotoStripProps = {
  imageUrls: string[];
  blurDataUrls: string[];
  title: string;
  /** Near the top of the page: every photo loads with the HTML, not after hydration. */
  isEager: boolean;
};

/** Where a touch began, and the photo past the strip's end at that moment. */
type TouchStart = { x: number; y: number; isAtEnd: boolean; nextIndex: number };
type PointerPosition = { x: number; y: number };

const SWIPE_THRESHOLD_PX = 24;

/**
 * Half a screen above and one below: far enough ahead to finish before the
 * visitor arrives. In pixels, since the spec resolves percentage margins
 * against the width and Chromium against the height.
 */
function preloadRootMargin(): string {
  const height = window.innerHeight;
  return `${Math.round(height / 2)}px 0px ${height}px 0px`;
}

/** Follows the CSS: the hover layout clips the strip, the swipe layout scrolls it. */
function isSwipeLayout(strip: HTMLElement): boolean {
  return getComputedStyle(strip).overflowX !== "hidden";
}

function isOnScreen(element: HTMLElement): boolean {
  const bounds = element.getBoundingClientRect();
  return bounds.bottom > 0 && bounds.top < window.innerHeight;
}

/**
 * Every photo of a multi-photo listing: a swipeable strip on touch, and a stack
 * that flips with the cursor under `can-hover`. CSS alone picks the layout.
 * Photos after the cover preload as the card nears the screen, and a photo is
 * shown only once decoded: until then the current one stays and its bar fills.
 */
export function PhotoStrip({
  imageUrls,
  blurDataUrls,
  title,
  isEager,
}: PhotoStripProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<TouchStart | null>(null);
  const lastPointerRef = useRef<PointerPosition | null>(null);
  const count = imageUrls.length;
  const [state, dispatch] = useReducer(
    photoStripReducer,
    initialPhotoStripState(count, isEager),
  );
  const { isNearView, activeIndex, targetIndex, advanceIndex } = state;
  const readyCount = readyRunLength(state.readyPhotos);

  // Matches the bars to the strip when a kept-alive page is shown again.
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    dispatch({
      type: "scroll",
      index: photoIndexAtScroll(strip.scrollLeft, strip.clientWidth, count),
    });
  }, [count]);

  // A request still pending when the page is hidden must not advance it later.
  useEffect(() => () => dispatch({ type: "cancel" }), []);

  useEffect(() => {
    const strip = stripRef.current;
    if (isNearView || !strip) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          dispatch({ type: "near" });
        }
      },
      { rootMargin: preloadRootMargin() },
    );
    observer.observe(strip);
    return () => observer.disconnect();
  }, [isNearView]);

  // Never under a finger, and never for a card that left the screen meanwhile.
  useEffect(() => {
    const strip = stripRef.current;
    if (advanceIndex === null || !strip) return;
    if (touchStartRef.current === null && isOnScreen(strip)) {
      strip.scrollTo({
        left: advanceIndex * strip.clientWidth,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    }
    dispatch({ type: "advanced" });
  }, [advanceIndex]);

  function ownsHover(event: PointerEvent<HTMLDivElement>): boolean {
    const strip = stripRef.current;
    return (
      event.pointerType !== "touch" && strip !== null && !isSwipeLayout(strip)
    );
  }

  // A card scrolled under a resting cursor gets pointer events at the same spot.
  function handlePointerMove(event: PointerEvent<HTMLDivElement>): void {
    const last = lastPointerRef.current;
    lastPointerRef.current = { x: event.clientX, y: event.clientY };
    if (!last || (last.x === event.clientX && last.y === event.clientY)) return;
    if (!ownsHover(event)) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    dispatch({
      type: "point",
      index: photoIndexAtPointer(
        event.clientX - bounds.left,
        bounds.width,
        count,
      ),
    });
  }

  function handlePointerLeave(event: PointerEvent<HTMLDivElement>): void {
    lastPointerRef.current = null;
    if (!ownsHover(event)) return;
    dispatch({ type: "leave" });
  }

  function handleScroll(): void {
    const strip = stripRef.current;
    if (!strip) return;
    dispatch({
      type: "scroll",
      index: photoIndexAtScroll(strip.scrollLeft, strip.clientWidth, count),
    });
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>): void {
    const strip = stripRef.current;
    const touch = event.touches[0];
    if (!strip || !touch || !isSwipeLayout(strip)) return;

    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      isAtEnd: strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1,
      nextIndex: readyCount,
    };
  }

  function handleTouchCancel(): void {
    touchStartRef.current = null;
  }

  // The strip ends at the last ready photo, so a swipe past it asks for the
  // next one, and any swipe back drops that request.
  function handleTouchEnd(event: TouchEvent<HTMLDivElement>): void {
    const start = touchStartRef.current;
    const touch = event.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (
      Math.abs(deltaX) < SWIPE_THRESHOLD_PX ||
      Math.abs(deltaX) <= Math.abs(deltaY)
    ) {
      return;
    }
    if (deltaX > 0) {
      dispatch({ type: "cancel" });
      return;
    }
    if (start.isAtEnd && start.nextIndex < count) {
      dispatch({ type: "reach", index: start.nextIndex });
    }
  }

  function handleReady(index: number): void {
    const strip = stripRef.current;
    dispatch({
      type: "ready",
      index,
      isSwipe: strip !== null && isSwipeLayout(strip),
    });
  }

  return (
    <div
      data-slot='card-photos'
      className='group/photos absolute inset-0'
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div
        ref={stripRef}
        tabIndex={-1}
        onScroll={handleScroll}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        className={cn(
          "absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain can-hover:block can-hover:overflow-hidden",
          HIDDEN_SCROLLBAR_CLASS,
        )}
      >
        {imageUrls.map((url, index) => (
          <div
            key={index}
            className={cn(
              "relative size-full shrink-0 snap-start overflow-hidden can-hover:absolute can-hover:inset-0",
              index >= readyCount && "hidden can-hover:block",
              index > 0 &&
                index !== activeIndex &&
                "can-hover:pointer-events-none can-hover:opacity-0",
            )}
          >
            {(index === 0 || isNearView) && (
              <GownCardImage
                src={url}
                blurDataUrl={blurDataUrls[index]}
                alt={index === 0 ? title : ""}
                loading={index === 0 && !isEager ? undefined : "eager"}
                fetchPriority={index === 0 ? undefined : "low"}
                onReady={index === 0 ? undefined : () => handleReady(index)}
                className='[[data-slot=card-photos]:hover_&]:scale-100'
              />
            )}
          </div>
        ))}
      </div>
      <span className='sr-only'>{count} photos</span>
      <PhotoStripBars
        count={count}
        activeIndex={activeIndex}
        targetIndex={targetIndex}
      />
    </div>
  );
}
