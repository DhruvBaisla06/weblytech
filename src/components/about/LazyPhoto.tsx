"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * Leadership photo that is requested only when the visitor is about to reach it.
 *
 * Native `loading="lazy"` is not enough on a slow connection profile: Chrome widens its lazy-load margin to several
 * screens, so all three portraits (about 75 KB) were fetched before the headline had finished its first paint. Here the
 * frame is always reserved (the parent owns the aspect ratio, so there is no layout shift), the image element is added
 * about 600 px before it scrolls into view, and visitors without JavaScript get the same image inside <noscript>.
 */
export function LazyPhoto({ alt, ...props }: ImageProps & { alt: string }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = anchor.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const t = window.setTimeout(() => setNear(true), 0);
      return () => window.clearTimeout(t);
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={anchor} className="absolute inset-0 block">
      {near ? <Image alt={alt} {...props} /> : null}
      <noscript>
        <Image alt={alt} {...props} />
      </noscript>
    </span>
  );
}
