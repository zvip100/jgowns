import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SKELETON_SHIMMER_CLASS } from "@/lib/styles";

import ListingsGridWrap from "./ListingsGridWrap";

const STAGGER = [
  {
    card: "[animation-delay:0ms]",
    title: "[animation-delay:60ms]",
    meta: "[animation-delay:90ms]",
    price: "[animation-delay:120ms]",
  },
  {
    card: "[animation-delay:100ms]",
    title: "[animation-delay:160ms]",
    meta: "[animation-delay:190ms]",
    price: "[animation-delay:220ms]",
  },
  {
    card: "[animation-delay:200ms]",
    title: "[animation-delay:260ms]",
    meta: "[animation-delay:290ms]",
    price: "[animation-delay:320ms]",
  },
  {
    card: "[animation-delay:300ms]",
    title: "[animation-delay:360ms]",
    meta: "[animation-delay:390ms]",
    price: "[animation-delay:420ms]",
  },
] as const;

export default function ListingsSkeleton() {
  return (
    <>
      <div className='mb-4 flex justify-end' aria-hidden>
        <Skeleton className={`${SKELETON_SHIMMER_CLASS} h-4 w-32 rounded-full sm:h-4.5 sm:w-36`} />
      </div>

      <div>
        <ListingsGridWrap>
          {STAGGER.map((delays, i) => (
            <Card
              key={i}
              className={`surface-panel hairline gap-0 overflow-hidden rounded-3xl bg-transparent p-0 py-0 ring-0 ${delays.card}`}
            >
              <Skeleton
                className={`${SKELETON_SHIMMER_CLASS} aspect-3/4 w-full rounded-none ${delays.card}`}
              />
              <CardContent className='space-y-2 bg-[#efe7dc]/40 p-4 sm:p-5'>
                <Skeleton
                  className={`${SKELETON_SHIMMER_CLASS} h-5 w-4/5 rounded-full sm:h-6.25 ${delays.title}`}
                />
                <Skeleton
                  className={`${SKELETON_SHIMMER_CLASS} h-4 w-1/2 rounded-full sm:h-5 ${delays.meta}`}
                />
                <div className='flex h-6 items-center justify-between sm:h-7'>
                  <Skeleton
                    className={`${SKELETON_SHIMMER_CLASS} h-4 w-1/3 rounded-full ${delays.price}`}
                  />
                  <Skeleton
                    className={`${SKELETON_SHIMMER_CLASS} h-5 w-1/4 rounded-full ${delays.price}`}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </ListingsGridWrap>

        <p
          className='mt-8 text-center text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[#b09d8c]'
          aria-live='polite'
          aria-label='Loading gowns'
        >
          Discovering gowns for you
          <span className='ml-1 inline-flex gap-0.5'>
            <span className='animate-bounce [animation-delay:0ms]'>·</span>
            <span className='animate-bounce [animation-delay:150ms]'>·</span>
            <span className='animate-bounce [animation-delay:300ms]'>·</span>
          </span>
        </p>
      </div>
    </>
  );
}
