import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({ src, alt, className, loading }: { src: string; alt: string; className: string; loading?: string }) =>
    React.createElement("img", { src, alt, className, loading }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, className }: { href: string; children: React.ReactNode; className: string }) =>
    React.createElement("a", { href, className }, children),
}));

import GownCard from "@/app/(main)/browse/GownCard";

import { makeListing, makeSize } from "./support/listing-fixtures";

import type { ComponentProps } from "react";
import type { ListingWithSizes } from "@/lib/types";

type CardProps = Omit<ComponentProps<typeof GownCard>, "listing">;

function html(overrides: Partial<ListingWithSizes> = {}, props: CardProps = {}): string {
  return renderToStaticMarkup(
    React.createElement(GownCard, { listing: makeListing(overrides), ...props }),
  );
}

describe("GownCard", () => {
  it("shows title, size, location and price, in that order", () => {
    const out = html();
    const order = ["Ivory Lace Gown</h3>", "Size ", "Monsey", "$450"].map((t) => out.indexOf(t));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("leaves the condition off the card", () => {
    expect(html()).not.toContain("Needs Alterations");
  });

  it("keeps the price on the right when a listing has no location", () => {
    const out = html({ location: "" });
    expect(out).not.toContain("lucide-map-pin");
    expect(out).toMatch(/ml-auto[^>]*>\$450/);
  });

  it("emphasizes only the matched sizes", () => {
    const out = html(
      { sizes: [makeSize(), makeSize({ id: "size-2", size: "10" })] },
      { matchedSizePairs: [{ sizeGroup: "adult", size: "10" }] },
    );
    expect(out).toContain('class="font-semibold text-[#5a4537]">10<');
    expect(out).not.toContain('class="font-semibold text-[#5a4537]">8<');
    expect(out).toContain("2 sizes available");
  });

  it("renders a plain photo for one image and the strip only for several", () => {
    expect(html()).not.toContain("card-photos\"");
    expect(html({ image_urls: ["a.webp", "b.webp"] })).toContain('data-slot="card-photos"');
  });

  it("zooms with the card and cancels the zoom under a hovered strip", () => {
    const out = html({ image_urls: ["a.webp", "b.webp"] });
    expect(out).toContain("can-hover:group-hover:scale-[1.045]");
    expect(out).toContain("[[data-slot=card-photos]:hover_&amp;]:scale-100");
  });

  it("keeps the second title line until the close has shrunk it", () => {
    const out = html();
    expect(out).toContain("-webkit-line-clamp_0s_250ms_allow-discrete");
    expect(out).toContain("can-hover:group-hover/info:delay-0");
  });

  it("loads the photo lazily unless the card is near the top of the page", () => {
    expect(html()).not.toContain("loading=");
    expect(html({}, { isEager: true })).toContain('loading="eager"');
  });

  it("puts every photo of an eager multi-photo card in the HTML", () => {
    const photos = ["a.webp", "b.webp", "c.webp"];
    const out = html({ image_urls: photos }, { isEager: true });
    expect(photos.every((photo) => out.includes(`src="${photo}"`))).toBe(true);
    expect(html({ image_urls: photos })).not.toContain('src="b.webp"');
  });

  it("carries the filters to the listing link", () => {
    expect(html()).toContain('href="/browse/listing-1"');
    expect(html({}, { backQuery: "category=bridal" })).toContain('href="/browse/listing-1?back=category%3Dbridal"');
  });
});
