'use client';

import { Heart } from 'lucide-react';

import { useWishlist } from '@/components/wishlist/WishlistProvider';
import { captureEvent } from '@/lib/analytics/client';
import { BUYER_EVENTS } from '@/lib/analytics/events';
import {
  ROUND_ICON_BUTTON_CLASS,
  ROUND_ICON_BUTTON_ACTIVE_CLASS,
  ROUND_ICON_BUTTON_IDLE_CLASS,
} from '@/lib/styles';
import { cn } from '@/lib/utils';

type WishlistButtonProps = {
  listingId: string;
  title: string;
  /** Canonical values for capture. The display `priceLabel` is never parsed for them. */
  category: string | null;
  price: number | null;
  priceLabel: string;
  image: string | null;
  blurDataUrl: string | null;
  status: 'active' | 'sold';
  sold: boolean;
};

export function WishlistButton({
  listingId,
  title,
  category,
  price,
  priceLabel,
  image,
  blurDataUrl,
  status,
  sold,
}: WishlistButtonProps) {
  const { isSaved, toggleItem, isHydrated } = useWishlist();

  // Before hydration, always render unsaved — localStorage hasn't been read
  // yet, so trusting it here would flash the wrong state.
  const saved = isHydrated && isSaved(listingId);

  // A sold listing can't be newly saved: show the button only to someone who
  // already saved it, so they can remove it. Removing flips `saved` to false and
  // the button disappears with no way to re-add.
  if (sold && !saved) return null;

  // A rejected add (wishlist full) is surfaced by toggleItem via a toast, and
  // captures nothing: the gown was never saved.
  function handleClick() {
    const outcome = toggleItem(
      listingId,
      { title, priceLabel, image, blurDataUrl },
      status,
    );
    if (outcome === 'rejected') return;

    captureEvent(
      outcome === 'added'
        ? BUYER_EVENTS.wishlistAdded
        : BUYER_EVENTS.wishlistRemoved,
      { listing_id: listingId, category, price },
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={saved}
      title={saved ? 'Remove from wishlist' : 'Add to wishlist'}
      aria-label={
        saved ? `Remove ${title} from wishlist` : `Save ${title} to wishlist`
      }
      className={cn(
        ROUND_ICON_BUTTON_CLASS,
        saved ? ROUND_ICON_BUTTON_ACTIVE_CLASS : ROUND_ICON_BUTTON_IDLE_CLASS,
      )}
    >
      <Heart
        className={cn('size-5', saved && 'fill-current')}
        aria-hidden="true"
      />
    </button>
  );
}
