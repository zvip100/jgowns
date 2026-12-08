import type { ListingSize, ListingWithSizes } from "@/lib/types";

export function makeSize(overrides: Partial<ListingSize> = {}): ListingSize {
  return {
    id: "size-1",
    listing_id: "listing-1",
    size: "8",
    size_group: "adult",
    price: 450,
    status: "available",
    sort_order: 0,
    created_at: "2026-11-01T00:00:00Z",
    ...overrides,
  };
}

export function makeListing(
  overrides: Partial<ListingWithSizes> = {},
): ListingWithSizes {
  return {
    id: "listing-1",
    user_id: "user-1",
    title: "Ivory Lace Gown",
    description: null,
    color: "Ivory",
    location: "Monsey",
    condition: "Needs Alterations",
    category: "bridal",
    sell_mode: "individual",
    bundle_price: null,
    image_urls: ["a.webp"],
    image_blur_data_urls: [],
    contact_email: "seller@example.com",
    contact_phone: null,
    contact_methods: [],
    status: "active",
    created_at: "2026-11-01T00:00:00Z",
    suspension_slug: null,
    suspension_reason: null,
    previous_status: null,
    sizes: [makeSize()],
    ...overrides,
  };
}
