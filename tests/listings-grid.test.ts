import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/(main)/browse/GownCard", () => ({
  default: ({ listing, isEager }: { listing: { id: string }; isEager?: boolean }) =>
    React.createElement("i", { "data-id": listing.id, "data-eager": String(isEager) }),
}));

import ListingsGrid from "@/app/(main)/browse/ListingsGrid";

import { makeListing } from "./support/listing-fixtures";

import type { ComponentProps } from "react";

type GridProps = ComponentProps<typeof ListingsGrid>;

function html(overrides: Partial<GridProps> = {}): string {
  return renderToStaticMarkup(
    React.createElement(ListingsGrid, {
      listings: [],
      error: null,
      totalCount: 0,
      page: 1,
      filters: {},
      ...overrides,
    }),
  );
}

describe("ListingsGrid", () => {
  it("loads the first 8 cards with the HTML and the rest lazily", () => {
    const listings = Array.from({ length: 10 }, (_value, index) => makeListing({ id: `listing-${index}` }));
    const eager = [...html({ listings, totalCount: 10 }).matchAll(/data-eager="(\w+)"/g)].map((match) => match[1]);
    expect(eager).toEqual([...Array(8).fill("true"), "false", "false"]);
  });

  it("shows the read error instead of cards", () => {
    expect(html({ error: { message: "unavailable" } })).toContain("Couldn&#x27;t load gowns");
  });

  it("tells a filtered search with no matches to adjust its filters", () => {
    expect(html({ filters: { category: "bridal" } })).toContain("Try adjusting your filters.");
  });

  it("invites the first listing when the marketplace is empty", () => {
    expect(html()).toContain("Be the first to list.");
  });
});
