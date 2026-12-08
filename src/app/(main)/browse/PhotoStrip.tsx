"use client";

import { useEffect, useRef, useState } from "react";

import { HIDDEN_SCROLLBAR_CLASS } from "@/lib/styles";
import { cn } from "@/lib/utils";

import { GownCardImage } from "./GownCardImage";

import type { PointerEvent } from "react";

type PhotoStripProps = {
  imageUrls: string[];
  blurDataUrls: string[];
  title: string;
};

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

/**
 * Every photo of a multi-photo listing: a swipeable strip on touch, and a stack
 * that flips with the cursor under `can-hover`. CSS alone picks the layout.
 * Photos after the cover load on the first hover or swipe.
 */
export function PhotoStrip({
  imageUrls,
  blurDataUrls,
  title,
}: PhotoStripProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isEngaged, setIsEngaged] = useState(false);
  const count = imageUrls.length;

  // Catches a swipe made before hydration, and a kept-alive page shown again.
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const index = photoIndexAtScroll(
      strip.scrollLeft,
      strip.clientWidth,
      count,
    );
    setActiveIndex(index);
    if (index > 0) setIsEngaged(true);
  }, [count]);

  // A scrollable strip is in swipe layout, where scrolling owns the index.
  function ownsHover(event: PointerEvent<HTMLDivElement>): boolean {
    const strip = stripRef.current;
    return (
      event.pointerType !== "touch" &&
      strip !== null &&
      strip.scrollWidth <= strip.clientWidth
    );
  }

  function handlePointer(event: PointerEvent<HTMLDivElement>): void {
    if (!ownsHover(event)) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    setIsEngaged(true);
    setActiveIndex(
      photoIndexAtPointer(event.clientX - bounds.left, bounds.width, count),
    );
  }

  function handlePointerLeave(event: PointerEvent<HTMLDivElement>): void {
    if (!ownsHover(event)) return;
    setActiveIndex(0);
  }

  function handleScroll(): void {
    const strip = stripRef.current;
    if (!strip) return;
    setIsEngaged(true);
    setActiveIndex(
      photoIndexAtScroll(strip.scrollLeft, strip.clientWidth, count),
    );
  }

  return (
    <div
      data-slot='card-photos'
      className='group/photos absolute inset-0'
      onPointerEnter={handlePointer}
      onPointerMove={handlePointer}
      onPointerLeave={handlePointerLeave}
    >
      <div
        ref={stripRef}
        tabIndex={-1}
        onScroll={handleScroll}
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
              index > 0 &&
                index !== activeIndex &&
                "can-hover:pointer-events-none can-hover:opacity-0",
            )}
          >
            {(index === 0 || isEngaged) && (
              <GownCardImage
                src={url}
                blurDataUrl={blurDataUrls[index]}
                alt={index === 0 ? title : ""}
                loading={index === 0 ? undefined : "eager"}
                className='[[data-slot=card-photos]:hover_&]:scale-100'
              />
            )}
          </div>
        ))}
      </div>
      <span className='sr-only'>{count} photos</span>
      <div
        aria-hidden
        className='pointer-events-none absolute inset-x-4 bottom-3 flex gap-1 transition-opacity duration-200 can-hover:opacity-0 can-hover:group-hover/photos:opacity-100'
      >
        {imageUrls.map((_url, index) => (
          <span
            key={index}
            className={cn(
              "h-0.75 flex-1 rounded-full shadow-[0_0_3px_rgba(49,38,29,0.45)] transition-colors",
              index === activeIndex ? "bg-white" : "bg-[#7e644b]/45",
            )}
          />
        ))}
      </div>
    </div>
  );
}
