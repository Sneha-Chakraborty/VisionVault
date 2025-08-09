// src/components/Uploader/Uploader.jsx
import React, { useCallback, useRef, useState } from "react";
import { Upload, Plus, Check, X } from "lucide-react";
import { fileToDataUrlResized } from "../../lib/utils";

/**
 * Uploader
 *
 * Props:
 * - addImages: (items: {name, src}[], targetCats: string[]) => void
 * - categories: string[]
 * - addCategory: (label: string) => void
 */
export default function Uploader({ addImages, categories = [], addCategory }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const [selectedCats, setSelectedCats] = useState(() => new Set(["Uncategorized"]));
  const [newCat, setNewCat] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastCount, setLastCount] = useState(0);

  const pickFiles = () => inputRef.current?.click();

  const toggleCat = (c) => {
    setSelectedCats((prev) => {
      const next = new Set(prev);
      if (c === "Uncategorized") {
        // single-select default-like behavior for Uncategorized
        if (!next.has("Uncategorized")) next.clear();
        next.add("Uncategorized");
        return next;
      }
      next.delete("Uncategorized");
      if (next.has(c)) next.delete(c);
      else next.add(c);
      if (next.size === 0) next.add("Uncategorized");
      return next;
    });
  };

  const handleNewCat = () => {
    const label = (newCat || "").trim();
    if (!label) return;
    addCategory?.(label);
    setSelectedCats((prev) => {
      const next = new Set(prev);
      next.delete("Uncategorized");
      next.add(label);
      return next;
    });
    setNewCat("");
  };

  const processFiles = useCallback(
    async (fileList) => {
      const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
      if (!files.length) return;

      setBusy(true);
      try {
        const items = [];
        for (const f of files) {
          const src = await fileToDataUrlResized(f); // already optimized
          items.push({ name: f.name, src });
        }
        const cats = Array.from(selectedCats);
        addImages?.(items, cats.length ? cats : ["Uncategorized"]);
        setLastCount(items.length);
      } finally {
        setBusy(false);
      }
    },
    [addImages, selectedCats]
  );

  const onInputChange = async (e) => {
    await processFiles(e.target.files);
    e.target.value = ""; // allow same files re-pick
  };

  const onDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    await processFiles(e.dataTransfer?.files);
  };

  return (
    <div
      className={[
        "relative rounded-2xl border-2 border-dashed transition",
        "bg-white dark:bg-neutral-900",
        dragOver
          ? "border-blue-500 bg-blue-50/40 dark:bg-blue-900/10"
          : "border-neutral-200 dark:border-neutral-800",
      ].join(" ")}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={(e) => {
        // only when truly leaving the box
        if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(false);
      }}
      onDrop={onDrop}
    >
      {/* Top controls */}
      <div className="p-4 sm:p-5 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-neutral-700 dark:text-neutral-300">
            Drop images here or use the picker. Assign categories below.
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={onInputChange}
            />
            <button
              onClick={pickFiles}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-neutral-900 text-white text-sm hover:bg-black dark:bg-white dark:text-black dark:hover:bg-neutral-100"
              title="Pick images"
              disabled={busy}
            >
              <Upload className="size-4" />
              Choose files
            </button>
          </div>
        </div>
      </div>

      {/* Category assign */}
      <div className="p-4 sm:p-5">
        <div className="text-sm text-neutral-700 dark:text-neutral-300 mb-2">Assign to:</div>
        <div className="flex flex-wrap gap-2">
          {/* Uncategorized first */}
          <Chip
            label="Uncategorized"
            active={selectedCats.has("Uncategorized")}
            onClick={() => toggleCat("Uncategorized")}
          />
          {categories
            .filter((c) => c !== "Uncategorized")
            .map((c) => (
              <Chip key={c} label={c} active={selectedCats.has(c)} onClick={() => toggleCat(c)} />
            ))}
        </div>

        {/* New category */}
        <div className="mt-4 flex items-center gap-2">
          <input
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            placeholder="New category"
            className="px-3 py-2 rounded-xl border bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-sm w-48"
          />
          <button
            onClick={handleNewCat}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-sm border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            <Plus className="size-4" />
            Add
          </button>

          {/* Info / status */}
          <div className="ml-auto text-xs text-neutral-600 dark:text-neutral-400">
            {busy ? (
              <span className="inline-flex items-center gap-2">
                <Spinner /> Processing…
              </span>
            ) : lastCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400">
                <Check className="size-4" />
                Added {lastCount}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Dropzone center content */}
      <div className="p-8 sm:p-12 grid place-items-center text-center">
        <div className="max-w-md">
          <div className="mx-auto mb-3 size-12 rounded-2xl grid place-items-center border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800">
            <Upload className="size-6 text-neutral-600 dark:text-neutral-300" />
          </div>
          <div className="text-neutral-900 dark:text-neutral-100 font-medium">
            Drag & drop images here
          </div>
          <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
            JPG, PNG, GIF, WebP. Multiple files supported.
          </div>
          <div className="mt-4">
            <button
              onClick={pickFiles}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-neutral-900 text-white text-sm hover:bg-black dark:bg-white dark:text-black dark:hover:bg-neutral-100"
              disabled={busy}
            >
              <Upload className="size-4" />
              Browse files
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- helpers ---------------- */

function Chip({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={[
        "px-3 py-1.5 rounded-full text-sm border transition",
        active
          ? "bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-black dark:border-white"
          : "bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800",
      ].join(" ")}
      title={active ? "Selected" : "Select"}
    >
      {label}
    </button>
  );
}

function Spinner() {
  return (
    <span className="inline-block size-4 border-2 border-neutral-300 dark:border-neutral-600 border-t-transparent rounded-full animate-spin align-[-2px]" />
  );
}
