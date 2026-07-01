import { useEffect, useState } from "react";

interface LazyAssetImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  draggable?: boolean;
  delayMs?: number;
  loading?: "eager" | "lazy";
}

export function LazyAssetImage({
  src,
  alt,
  className,
  style,
  draggable = false,
  delayMs = 0,
  loading = "lazy",
}: LazyAssetImageProps) {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    const image = new Image();

    const startLoading = () => {
      image.decoding = "async";
      image.src = src;

      if (image.complete) {
        if (!cancelled) {
          setIsReady(true);
        }
        return;
      }

      image.onload = () => {
        if (!cancelled) {
          setIsReady(true);
        }
      };

      image.onerror = () => {
        if (!cancelled) {
          setIsReady(true);
        }
      };
    };

    setIsReady(false);

    if (delayMs > 0) {
      timer = window.setTimeout(startLoading, delayMs);
    } else {
      startLoading();
    }

    return () => {
      cancelled = true;
      if (timer) {
        window.clearTimeout(timer);
      }
      image.onload = null;
      image.onerror = null;
    };
  }, [delayMs, src]);

  if (!isReady) {
    return null;
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      draggable={draggable}
      loading={loading}
      decoding="async"
    />
  );
}
