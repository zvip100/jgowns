import Link from "next/link";
import { Layers, MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  availableSizes,
  listingPriceSummary,
  sortListingSizes,
} from "@/lib/listing-variants";

import { GownCardImage } from "./GownCardImage";
import { PhotoStrip } from "./PhotoStrip";

import type { ListingWithSizes, SizeGroupSlug } from "@/lib/types";

type GownCardProps = {
  listing: ListingWithSizes;
  /** Filter query only (e.g. `category=bridal`); omit when no filters. */
  backQuery?: string;
  /** Active size filters — matching sizes are highlighted in the summary. */
  matchedSizePairs?: { sizeGroup: SizeGroupSlug; size: string }[];
  /** Near the top of the page: its photos load with the HTML. */
  isEager?: boolean;
};

export default function GownCard({
  listing,
  backQuery,
  matchedSizePairs,
  isEager = false,
}: GownCardProps) {
  const sizes = sortListingSizes(availableSizes(listing.sizes));
  const matchedKeys = new Set(
    (matchedSizePairs ?? []).map((p) => `${p.sizeGroup}:${p.size}`),
  );
  const href = backQuery
    ? `/browse/${listing.id}?back=${encodeURIComponent(backQuery)}`
    : `/browse/${listing.id}`;

  return (
    <Link
      href={href}
      className='group block h-full'
      style={{ viewTransitionName: `card-${listing.id}` }}
    >
      <Card className='surface-panel hairline h-full gap-0 overflow-hidden rounded-3xl bg-transparent p-0 text-card-foreground ring-0'>
        <div className='relative isolate aspect-3/4 overflow-hidden bg-[#efe7dc]'>
          {listing.image_urls.length > 1 ? (
            <PhotoStrip
              key={listing.image_urls.join(" ")}
              imageUrls={listing.image_urls}
              blurDataUrls={listing.image_blur_data_urls}
              title={listing.title}
              isEager={isEager}
            />
          ) : (
            <GownCardImage
              src={listing.image_urls[0]}
              blurDataUrl={listing.image_blur_data_urls[0]}
              alt={listing.title}
              loading={isEager ? "eager" : undefined}
            />
          )}
          {listing.color && (
            <Badge
              variant='outline'
              className='pointer-events-none absolute left-4 top-4 h-auto rounded-full border-white/80 bg-white/70 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.15em] text-[#7e644b] backdrop-blur-md'
            >
              {listing.color}
            </Badge>
          )}
          {sizes.length > 1 && (
            <Badge
              variant='outline'
              aria-label={`${sizes.length} sizes available`}
              className='pointer-events-none absolute right-4 top-4 h-auto gap-1 rounded-full border-white/80 bg-white/70 px-2.5 py-1 text-[0.72rem] font-semibold text-[#7e644b] backdrop-blur-md'
            >
              <Layers className='size-3 shrink-0' aria-hidden />
              {sizes.length}
            </Badge>
          )}
        </div>
        <CardContent className='group/info relative isolate flex flex-1 flex-col gap-2 bg-[#fffbf4] p-4 sm:p-5'>
          {/* One line tall under `can-hover`, so the second line grows up over the photo. Closing keeps two lines until the height has shrunk. */}
          <div className='mb-auto text-[1rem] leading-tight sm:text-[1.25rem] can-hover:flex can-hover:h-lh can-hover:items-end'>
            <div className='relative min-w-0 before:absolute before:-inset-x-4 before:-top-4 before:bottom-0 before:-z-10 sm:before:-inset-x-5 sm:before:-top-5 can-hover:w-full can-hover:before:bg-[#fffbf4]'>
              <h3 className='line-clamp-2 leading-tight wrap-break-word text-[#3f3025] can-hover:line-clamp-1 can-hover:max-h-lh can-hover:[transition:max-height_250ms_ease-out,-webkit-line-clamp_0s_250ms_allow-discrete] can-hover:group-hover/info:line-clamp-2 can-hover:group-hover/info:max-h-[2lh] can-hover:group-hover/info:delay-0 can-hover:group-focus-visible:line-clamp-2 can-hover:group-focus-visible:max-h-[2lh] can-hover:group-focus-visible:delay-0 motion-reduce:transition-none'>
                {listing.title}
              </h3>
            </div>
          </div>
          <p className='truncate text-xs text-[#7d6652] sm:text-sm'>
            {sizes.length === 1 ? "Size " : "Sizes "}
            {sizes.map((s, i) => (
              <span key={s.id}>
                {i > 0 ? ", " : ""}
                <span
                  className={
                    matchedKeys.has(`${s.size_group}:${s.size}`)
                      ? "font-semibold text-[#5a4537]"
                      : undefined
                  }
                >
                  {s.size}
                </span>
              </span>
            ))}
          </p>
          <div className='flex items-center gap-3'>
            {listing.location && (
              <span className='flex min-w-0 items-center gap-1 text-xs text-[#7d6652] sm:text-sm'>
                <MapPin className='size-3.5 shrink-0' aria-hidden />
                <span className='truncate'>{listing.location}</span>
              </span>
            )}
            <span className='ml-auto shrink-0 text-base font-semibold text-[#8a6232] sm:text-lg'>
              {listingPriceSummary(listing)}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
