// src/components/Gallery/CategoryGrid.jsx
import React from "react";
import PhotoCard from "./PhotoCard";

/**
 * CategoryGrid
 *
 * Props:
 * - title: string
 * - images: { id, name, src, categories: string[] }[]
 * - onOpen: (index: number) => void
 * - removeImage: (id: string) => void
 * - updateImageCats: (id: string, cats: string[]) => void
 * - allCategories: string[]
 */
export default function CategoryGrid({
  title,
  images = [],
  onOpen,
  removeImage,
  updateImageCats,
  allCategories = [],
}) {
  return (
    <section className="mt-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{title}</h3>
        {!!images.length && (
          <div className="text-xs text-neutral-600 dark:text-neutral-400">
            Showing {images.length} item{images.length > 1 ? "s" : ""}
          </div>
        )}
      </div>

      {/* Grid / Empty state */}
      {images.length ? (
        <div className="mt-3 grid gap-4 sm:gap-5 grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {images.map((img, index) => (
            <PhotoCard
              key={img.id}
              img={img}
              onOpen={() => onOpen?.(index)}
              removeImage={removeImage}
              updateImageCats={updateImageCats}
              allCategories={allCategories}
            />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 text-center">
          <div className="text-neutral-800 dark:text-neutral-100 font-medium">
            No images in this category yet
          </div>
          <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
            Use the Upload button above or drag &amp; drop images anywhere.
          </div>
        </div>
      )}
    </section>
  );
}
