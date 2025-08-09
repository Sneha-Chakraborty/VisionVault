// src/components/Gallery/CarouselRow.jsx
import React, { useMemo, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PhotoCard from "./PhotoCard";

/**
 * CarouselRow
 *
 * Props:
 * - title: string
 * - images: { id, name, src, categories: string[] }[]
 * - onOpen: (index: number) => void
 * - removeImage: (id: string) => void
 * - updateImageCats: (id: string, cats: string[]) => void
 * - allCategories: string[]
 */
export default function CarouselRow({
  title,
  images = [],
  onOpen,
  removeImage,
  updateImageCats,
  allCategories = [],
}) {
  const scrollerRef = useRef(null);

  const hasItems = images?.length > 0;

  const scrollBy = (dir = 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const amount = Math.round(el.clientWidth * 0.9);
    el.scrollBy({ left: dir * amount, behavior: "smooth" });
  };

  // show/hide arrows based on overflow
  const canScroll = useMemo(() => {
    const el = scrollerRef.current;
    if (!el) return false;
    return el.scrollWidth > el.clientWidth + 8;
  }, [images]);

  return (
    <section className="group/carousel">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-semibold">{title}</h3>

        {hasItems && (
          <div className="hidden sm:flex items-center gap-2">
            <button
              onClick={() => scrollBy(-1)}
              className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-40"
              disabled={!canScroll}
              aria-label="Scroll left"
              title="Scroll left"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={() => scrollBy(1)}
              className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-40"
              disabled={!canScroll}
              aria-label="Scroll right"
              title="Scroll right"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      {hasItems ? (
        <div className="relative">
          {/* overlay arrows on hover (mobile users can swipe) */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[var(--color-bg)]/80 to-transparent hidden md:block rounded-l-xl" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[var(--color-bg)]/80 to-transparent hidden md:block rounded-r-xl" />

          <div
            ref={scrollerRef}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-1 pr-1"
          >
            {images.map((img, index) => (
              <div key={img.id} className="min-w-[260px] max-w-[320px] snap-start">
                <PhotoCard
                  img={img}
                  onOpen={() => onOpen?.(index)}
                  removeImage={removeImage}
                  updateImageCats={updateImageCats}
                  allCategories={allCategories}
                />
              </div>
            ))}
          </div>

          {/* Floating arrow buttons (visible on hover) */}
          {hasItems && (
            <>
              <button
                onClick={() => scrollBy(-1)}
                className="hidden md:flex items-center justify-center absolute top-1/2 -translate-y-1/2 left-2 size-9 rounded-full bg-white/90 dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-800 shadow backdrop-blur pointer-events-auto opacity-0 group-hover/carousel:opacity-100 transition"
                aria-label="Scroll left"
                title="Scroll left"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                onClick={() => scrollBy(1)}
                className="hidden md:flex items-center justify-center absolute top-1/2 -translate-y-1/2 right-2 size-9 rounded-full bg-white/90 dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-800 shadow backdrop-blur pointer-events-auto opacity-0 group-hover/carousel:opacity-100 transition"
                aria-label="Scroll right"
                title="Scroll right"
              >
                <ChevronRight className="size-5" />
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 text-sm text-neutral-600 dark:text-neutral-400">
          No images yet. Add some to see them here.
        </div>
      )}
    </section>
  );
}
