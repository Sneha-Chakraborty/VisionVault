// src/components/Gallery/PhotoCard.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Trash2, Tags, Pencil, Check, X } from "lucide-react";

export default function PhotoCard({
  img,
  onOpen,
  removeImage,
  updateImageCats,
  allCategories = [],
}) {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(img.name || "");
  const [catsOpen, setCatsOpen] = useState(false);
  const [catsDraft, setCatsDraft] = useState(new Set(img.categories || []));
  const popRef = useRef(null);

  useEffect(() => {
    if (!catsOpen) return;
    const onDown = (e) => {
      if (!popRef.current) return;
      if (!popRef.current.contains(e.target)) setCatsOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setCatsOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [catsOpen]);

  const categories = useMemo(() => {
    const base = allCategories?.length ? [...allCategories] : [];
    if (!base.includes("Uncategorized")) base.unshift("Uncategorized");
    return base;
  }, [allCategories]);

  const toggleCat = (c) => {
    setCatsDraft((prev) => {
      const next = new Set(prev);
      if (next.has(c)) next.delete(c);
      else next.add(c);
      return next;
    });
  };

  const saveCats = () => {
    updateImageCats?.(img.id, Array.from(catsDraft));
    setCatsOpen(false);
  };

  const cancelCats = () => {
    setCatsDraft(new Set(img.categories || []));
    setCatsOpen(false);
  };

  const saveName = () => setEditingName(false);
  const cancelName = () => {
    setNameDraft(img.name || "");
    setEditingName(false);
  };

  return (
    // ❗️Removed `overflow-hidden` here so the popover isn’t clipped
    <div className="group relative rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm">
      {/* Image area keeps its own overflow clipping */}
      <button
        onClick={onOpen}
        className="block w-full aspect-[4/3] overflow-hidden rounded-t-xl"
        title="Open"
      >
        <img
          src={img.src}
          alt={img.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
        />
      </button>

      {/* Meta + actions */}
      <div className="p-3 flex items-start justify-between gap-2">
        {/* Name (inline edit) */}
        <div className="min-w-0 flex-1">
          {!editingName ? (
            <div className="flex items-center gap-2">
              <div className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                {nameDraft || "Untitled"}
              </div>
              <button
                className="opacity-0 group-hover:opacity-100 transition text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                title="Rename"
                onClick={() => setEditingName(true)}
              >
                <Pencil className="size-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="w-44 px-2 py-1 rounded-md border bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-sm text-neutral-900 dark:text-neutral-100"
                autoFocus
              />
              <button
                onClick={saveName}
                className="p-1 rounded-md bg-neutral-900 text-white hover:bg-black dark:bg-white dark:text-black dark:hover:bg-neutral-100"
                title="Save name"
              >
                <Check className="size-4" />
              </button>
              <button
                onClick={cancelName}
                className="p-1 rounded-md border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                title="Cancel"
              >
                <X className="size-4" />
              </button>
            </div>
          )}

          {/* Category chips (read-only preview) */}
          <div className="mt-1 flex flex-wrap gap-1.5">
            {(img.categories || []).map((c) => (
              <span
                key={c}
                className="px-2 py-0.5 rounded-full text-[11px] border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
              >
                {c}
              </span>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {/* Categories popover */}
          <div className="relative" ref={popRef}>
            <button
              onClick={() => setCatsOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border text-xs border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 bg-white dark:bg-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-800"
              title="Edit categories"
            >
              <Tags className="size-4" />
              <span className="hidden sm:inline">Tags</span>
            </button>

            {catsOpen && (
              // ❗️Open ABOVE and ensure it's on top with z-index
              <div className="absolute right-0 bottom-full mb-2 w-56 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-lg p-2 z-50">
                <div className="max-h-60 overflow-auto pr-1">
                  {categories.map((c) => {
                    const checked = catsDraft.has(c);
                    return (
                      <button
                        key={c}
                        onClick={() => toggleCat(c)}
                        className={[
                          "w-full text-left px-2 py-1.5 rounded-md text-sm flex items-center justify-between",
                          checked
                            ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
                            : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800",
                        ].join(" ")}
                      >
                        <span className="truncate">{c}</span>
                        {checked ? (
                          <span className="ml-2 inline-flex items-center justify-center rounded-sm bg-neutral-900 text-white dark:bg-white dark:text-black px-1 text-[10px]">
                            ✓
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex items-center justify-end gap-2">
                  <button
                    className="px-2.5 py-1.5 rounded-md border text-xs border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    onClick={cancelCats}
                  >
                    Cancel
                  </button>
                  <button
                    className="px-2.5 py-1.5 rounded-md bg-neutral-900 text-white text-xs hover:bg-black dark:bg-white dark:text-black dark:hover:bg-neutral-100"
                    onClick={saveCats}
                  >
                    Save
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Delete */}
          <button
            onClick={() => removeImage?.(img.id)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border text-xs border-neutral-200 dark:border-neutral-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
            title="Delete"
          >
            <Trash2 className="size-4" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}
