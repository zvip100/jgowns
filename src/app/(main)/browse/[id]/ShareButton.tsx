'use client';

import { Share } from 'lucide-react';

import { captureClientException, captureEvent } from '@/lib/analytics/client';
import { BUYER_EVENTS } from '@/lib/analytics/events';
import {
  ROUND_ICON_BUTTON_CLASS,
  ROUND_ICON_BUTTON_IDLE_CLASS,
} from '@/lib/styles';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';

import type { ListingSummaryProperties } from '@/lib/analytics/events';

type ShareButtonProps = {
  /** Absolute listing link built on the server, so no filter or `back` param can leak in. */
  url: string;
  title: string;
  shareProperties: ListingSummaryProperties;
};

export function ShareButton({ url, title, shareProperties }: ShareButtonProps) {
  async function copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
      captureEvent(BUYER_EVENTS.listingShared, {
        ...shareProperties,
        method: 'copy',
      });
    } catch (error) {
      captureClientException(error, 'browse.shareButton.copy');
      toast.error("Couldn't copy link");
    }
  }

  async function handleShare(): Promise<void> {
    if (typeof navigator.share !== 'function') return copyLink();

    try {
      await navigator.share({ title, url });
    } catch (error) {
      // AbortError is a closed menu. InvalidStateError is an earlier share the
      // browser still holds open: not our fault, but the button must still offer a copy.
      const name = error instanceof DOMException ? error.name : null;
      if (name === 'AbortError') return;
      if (name !== 'InvalidStateError') {
        captureClientException(error, 'browse.shareButton.share');
      }
      // The failed share used up this click, and Safari copies only inside one.
      toast.error("Couldn't open sharing", {
        action: { label: 'Copy link', onClick: copyLink },
      });
      return;
    }
    captureEvent(BUYER_EVENTS.listingShared, {
      ...shareProperties,
      method: 'native',
    });
  }

  return (
    <button
      type='button'
      onClick={handleShare}
      title='Share'
      aria-label={`Share ${title}`}
      className={cn(ROUND_ICON_BUTTON_CLASS, ROUND_ICON_BUTTON_IDLE_CLASS)}
    >
      <Share className='size-5' aria-hidden='true' />
    </button>
  );
}
