// src/components/Gallery/Lightbox.jsx
import React, { useEffect, useRef, useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Lightbox
 *
 * Props:
 * - images: { id, name, src }[]
 * - startIndex: number
 * - onClose: () => void
 */
export default function Lightbox({ images = [], startIndex = 0, onClose }) {
  const [index, setIndex] = useState(startIndex);
  const trackRef = useRef(null);

  useEffect(() => setIndex(startIndex), [startIndex]);

  // Keyboard controls
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index]);

  const has = images.length > 0;
  const prev = () => setIndex((i) => (i - 1 + images.length) % images.length);
  const next = () => setIndex((i) => (i + 1) % images.length);

  if (!has) return null;
  const img = images[index];

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm"
      onClick={(e) => {
        // close only when clicking backdrop
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      {/* Controls */}
      <div className="absolute top-4 left-0 right-0 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <div className="text-white/80 text-sm">
          {index + 1} / {images.length}
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-lg border border-white/30 bg-white/10 text-white hover:bg-white/20"
          title="Close (Esc)"
        >
          <X className="size-5" />
        </button>
      </div>

      {/* Prev / Next */}
      <div className="absolute inset-y-0 left-2 sm:left-4 flex items-center">
        <button
          onClick={prev}
          className="p-2 sm:p-3 rounded-full border border-white/30 bg-white/10 text-white hover:bg-white/20"
          aria-label="Previous"
          title="Previous (←)"
        >
          <ChevronLeft className="size-6" />
        </button>
      </div>
      <div className="absolute inset-y-0 right-2 sm:right-4 flex items-center">
        <button
          onClick={next}
          className="p-2 sm:p-3 rounded-full border border-white/30 bg-white/10 text-white hover:bg-white/20"
          aria-label="Next"
          title="Next (→)"
        >
          <ChevronRight className="size-6" />
        </button>
      </div>

      {/* Image area */}
      <div
        ref={trackRef}
        className="absolute inset-0 flex items-center justify-center px-4 sm:px-8"
      >
        <figure className="max-w-[96vw] max-h-[88vh]">
          <img
            src={img.src}
            alt={img.name || ""}
            className="block max-h-[88vh] max-w-[96vw] object-contain rounded-lg shadow-2xl"
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
            onClick={next}
            title="Click to next"
          />
          {img.name ? (
            <figcaption className="mt-3 text-center text-sm text-neutral-200">
              {img.name}
            </figcaption>
          ) : null}
        </figure>
      </div>
    </div>
  );
}
