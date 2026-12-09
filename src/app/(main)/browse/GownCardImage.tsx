import Image from "next/image";

import { IMAGE_QUALITY } from "@/lib/types";
import { blurProps, cn } from "@/lib/utils";

type GownCardImageProps = {
  src: string;
  blurDataUrl?: string;
  alt: string;
  loading?: "eager" | "lazy";
  fetchPriority?: "low";
  /** Called once the photo has decoded, or failed, so nothing waits on it forever. */
  onReady?: () => void;
  className?: string;
};

/** A card photo that zooms with the hovered card. */
export function GownCardImage({
  src,
  blurDataUrl,
  alt,
  loading,
  fetchPriority,
  onReady,
  className,
}: GownCardImageProps) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes='(max-width: 640px) 100vw, (max-width: 1024px) 56vw, 30vw'
      quality={IMAGE_QUALITY}
      loading={loading}
      fetchPriority={fetchPriority}
      onLoad={onReady}
      onError={onReady}
      draggable={false}
      className={cn(
        "object-cover transition duration-500 can-hover:group-hover:scale-[1.045]",
        className,
      )}
      {...blurProps(blurDataUrl)}
    />
  );
}
