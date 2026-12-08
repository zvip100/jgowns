import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { state } = vi.hoisted(() => ({ state: { saved: false } }));

vi.mock("@/components/wishlist/WishlistProvider", () => ({
  useWishlist: () => ({
    isSaved: () => state.saved,
    isHydrated: true,
    isOpen: true,
    isAuthenticated: true,
    count: 1,
    items: [
      {
        listingId: "listing-1",
        addedAt: "2026-11-01T00:00:00Z",
        snapshot: { title: "Ivory Gown", priceLabel: "$450", image: null, blurDataUrl: null },
        lastKnownStatus: "active",
      },
    ],
  }),
}));
vi.mock("@/components/ui/sheet", () => {
  const Pass = ({ children }: { children?: React.ReactNode }) => React.createElement("div", null, children);
  return { Sheet: Pass, SheetContent: Pass, SheetTitle: Pass, SheetDescription: Pass, SheetClose: Pass };
});
vi.mock("@/lib/analytics/client", () => ({ captureEvent: vi.fn(), captureClientException: vi.fn() }));
vi.mock("@/app/(main)/browse/[id]/BackLink", () => ({ BackLink: () => null }));
vi.mock("@/app/(main)/browse/[id]/ImageViewer", () => ({ ImageViewer: () => null }));
vi.mock("@/app/(main)/browse/[id]/ContactPanel", () => ({ ContactPanel: () => null }));
vi.mock("@/app/(main)/browse/[id]/ListingViewTracker", () => ({ ListingViewTracker: () => null }));
vi.mock("@/app/(main)/browse/[id]/ShareButton", () => ({
  ShareButton: (props: { url: string }) => React.createElement("i", { "data-share": props.url }),
}));

import { ListingDetail } from "@/app/(main)/browse/[id]/ListingDetail";
import { WishlistSheet } from "@/components/wishlist/WishlistSheet";
import { WishlistTrigger } from "@/components/wishlist/WishlistTrigger";
import { SITE_URL } from "@/lib/site";

import { makeListing, makeSize } from "./support/listing-fixtures";

import type { ListingWithSizes } from "@/lib/types";

const SHARE_TAG = `data-share="${SITE_URL}/browse/listing-1"`;
const soldSize = makeSize({ id: "size-2", size: "10", status: "sold" });

function html(overrides: Partial<ListingWithSizes> = {}): string {
  return renderToStaticMarkup(React.createElement(ListingDetail, { listing: makeListing(overrides) }));
}

describe("listing page actions", () => {
  beforeEach(() => {
    state.saved = false;
  });

  it("shares the bare listing link of an available gown", () => {
    expect(html()).toContain(SHARE_TAG);
  });

  it("keeps sharing while one size is still available", () => {
    expect(html({ sizes: [makeSize(), soldSize] })).toContain(SHARE_TAG);
  });

  it("has no share button once every size is sold, even on an active listing", () => {
    expect(html({ status: "active", sizes: [soldSize] })).not.toContain("data-share");
  });

  it("has no share button on a sold listing", () => {
    expect(html({ status: "sold", sizes: [soldSize] })).not.toContain("data-share");
  });

  it("titles the heart by what a click does", () => {
    expect(html()).toContain('title="Add to wishlist"');
    state.saved = true;
    expect(html()).toContain('title="Remove from wishlist"');
  });
});

describe("wishlist icon titles", () => {
  it("titles the navbar icon", () => {
    expect(renderToStaticMarkup(React.createElement(WishlistTrigger, {}))).toContain('title="Wishlist"');
  });

  it("titles the drawer's close and remove buttons", () => {
    const out = renderToStaticMarkup(React.createElement(WishlistSheet));
    expect(out).toContain('title="Close"');
    expect(out).toContain('title="Remove from wishlist"');
  });
});
