import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PhotoStripBars } from "@/app/(main)/browse/PhotoStripBars";

function bars(activeIndex: number, targetIndex: number | null): string[] {
  const html = renderToStaticMarkup(
    React.createElement(PhotoStripBars, { count: 3, activeIndex, targetIndex }),
  );
  return [...html.matchAll(/<span class="relative h-0\.75[^"]*">(.*?)<\/span>(?=<span class="relative|<\/div>)/g)].map(
    (match) => `${match[0].includes("bg-white") ? "active" : "idle"}${match[1].includes("photo-fill") ? "+fill" : ""}`,
  );
}

describe("PhotoStripBars", () => {
  it("draws one bar per photo and lights the one shown", () => {
    expect(bars(1, null)).toEqual(["idle", "active", "idle"]);
  });

  it("fills the bar of a photo that is still loading", () => {
    expect(bars(0, 2)).toEqual(["active", "idle", "idle+fill"]);
  });

  it("stays out of the accessibility tree and only shows under hover on desktop", () => {
    const html = renderToStaticMarkup(
      React.createElement(PhotoStripBars, { count: 2, activeIndex: 0, targetIndex: null }),
    );
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("can-hover:opacity-0 can-hover:group-hover/photos:opacity-100");
  });
});
