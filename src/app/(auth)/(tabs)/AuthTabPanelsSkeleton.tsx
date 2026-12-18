import { Skeleton } from '@/components/ui/skeleton';
import { SKELETON_SHIMMER_CLASS } from '@/lib/styles';

import type { AuthTab } from './AuthTabs';

const BUTTON_CLASS = `${SKELETON_SHIMMER_CLASS} h-[2.625rem] w-full rounded-full`;

function FieldSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-[0.97rem] items-center">
        <Skeleton className={`${SKELETON_SHIMMER_CLASS} h-2.5 w-20 rounded-full`} />
      </div>
      <Skeleton className={`${SKELETON_SHIMMER_CLASS} h-8 w-full rounded-full`} />
    </div>
  );
}

type AuthTabPanelsSkeletonProps = { activeTab: AuthTab };

/** Same block heights as `AuthTabPanels`, so the card does not move when the form appears. */
export default function AuthTabPanelsSkeleton({
  activeTab,
}: AuthTabPanelsSkeletonProps) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-5">
      <Skeleton className={BUTTON_CLASS} />
      <div className="flex h-[1.02rem] items-center">
        <Skeleton className={`${SKELETON_SHIMMER_CLASS} h-px w-full`} />
      </div>
      <FieldSkeleton />
      <FieldSkeleton />
      {activeTab === 'register' ? (
        <FieldSkeleton />
      ) : (
        <Skeleton
          className={`${SKELETON_SHIMMER_CLASS} mx-auto h-5 w-52 rounded-full`}
        />
      )}
      <Skeleton className={BUTTON_CLASS} />
    </div>
  );
}
