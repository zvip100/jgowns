import { cn } from "@/lib/utils";

type PhotoStripBarsProps = {
  count: number;
  activeIndex: number;
  /** A photo the visitor asked for that is still loading: its bar fills. */
  targetIndex: number | null;
};

/** One bar per photo: white for the one shown, filling for the one on its way. */
export function PhotoStripBars({
  count,
  activeIndex,
  targetIndex,
}: PhotoStripBarsProps) {
  return (
    <div
      aria-hidden
      className='pointer-events-none absolute inset-x-4 bottom-3 flex gap-1 transition-opacity duration-200 can-hover:opacity-0 can-hover:group-hover/photos:opacity-100'
    >
      {Array.from({ length: count }, (_value, index) => (
        <span
          key={index}
          className={cn(
            "relative h-0.75 flex-1 overflow-hidden rounded-full shadow-[0_0_3px_rgba(49,38,29,0.45)] transition-colors",
            index === activeIndex ? "bg-white" : "bg-[#7e644b]/45",
          )}
        >
          {index === targetIndex && <span className='photo-fill' />}
        </span>
      ))}
    </div>
  );
}
