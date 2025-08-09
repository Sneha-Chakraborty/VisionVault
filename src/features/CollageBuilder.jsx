// src/features/CollageBuilder.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Download, Shuffle, CheckSquare } from "lucide-react";
import { roundRect } from "../lib/utils";

/**
 * CollageBuilder layout modes:
 *  - grid   (custom columns)
 *  - 2x2
 *  - 3x3
 *  - 1x3    (one row, three columns per band)
 *  - 3x1    (three rows, one column per band)
 *  - mosaic (repeating 3x3 blocks with one 2x2 hero)
 */
export default function CollageBuilder({ categories, imagesByCategory }) {
  const [category, setCategory] = useState("All");

  // layout controls
  const [layoutMode, setLayoutMode] = useState("grid"); // 'grid' | '2x2' | '3x3' | '1x3' | '3x1' | 'mosaic'
  const [cols, setCols] = useState(3); // used only for 'grid'
  const [gap, setGap] = useState(16);
  const [radius, setRadius] = useState(16);
  const [bg, setBg] = useState("#111827");
  const [fit, setFit] = useState("cover"); // 'cover' | 'contain'
  const [shuffleSeed, setShuffleSeed] = useState(0);

  // selection
  const allImages = imagesByCategory.get(category) || [];
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [emptyOverride, setEmptyOverride] = useState(false); // lets Clear truly empty preview

  // derive selected images (in stable order unless shuffled)
  const selected = useMemo(() => {
    const arr = allImages.filter((im) => selectedIds.has(im.id));
    if (!arr.length && !emptyOverride) return allImages; // default to all
    return arr; // when emptyOverride=true and none selected => []
  }, [allImages, selectedIds, emptyOverride]);

  const images = useMemo(() => {
    if (!selected.length) return [];
    const seeded = [...selected];
    if (shuffleSeed) {
      let s = shuffleSeed;
      for (let i = seeded.length - 1; i > 0; i--) {
        s = (s * 9301 + 49297) % 233280;
        const j = Math.floor((s / 233280) * (i + 1));
        [seeded[i], seeded[j]] = [seeded[j], seeded[i]];
      }
    }
    return seeded;
  }, [selected, shuffleSeed]);

  // canvas + preview
  const canvasRef = useRef(null);
  const PREVIEW_W = 1200;
  const PREVIEW_H = 800;

  /* -------------------- Layout engine -------------------- */
  function computePlacements({ W, H, n }) {
    const placements = [];
    if (n === 0) return placements;

    // Fixed grids (2x2, 3x3, 1x3, 3x1)
    if (
      layoutMode === "2x2" ||
      layoutMode === "3x3" ||
      layoutMode === "1x3" ||
      layoutMode === "3x1"
    ) {
      // Columns per mode:
      // 2x2 -> 2 cols
      // 3x3 -> 3 cols
      // 1x3 -> 3 cols (one row, 3 across; rows added as needed)
      // 3x1 -> 1 col  (three rows, 1 across; rows added as needed)
      const C =
        layoutMode === "2x2" ? 2 :
        layoutMode === "3x3" ? 3 :
        layoutMode === "1x3" ? 3 : 1; // '3x1'

      const R = Math.ceil(n / C);
      const totalGapX = gap * (C + 1);
      const totalGapY = gap * (R + 1);
      const cellW = Math.floor((W - totalGapX) / C);
      const cellH = Math.floor((H - totalGapY) / R);

      for (let idx = 0; idx < n; idx++) {
        const c = idx % C;
        const r = Math.floor(idx / C);
        const x = gap + c * (cellW + gap);
        const y = gap + r * (cellH + gap);
        placements.push({ x, y, w: cellW, h: cellH, r: 0 });
      }
      return placements;
    }

    // Mosaic (3x3 cell blocks with a 2x2 hero, repeats downward)
    if (layoutMode === "mosaic") {
      const C = 3;
      const blockRows = 3;
      const pattern = [
        { cx: 0, cy: 0, cw: 2, ch: 2 }, // hero (2x2)
        { cx: 2, cy: 0, cw: 1, ch: 1 },
        { cx: 2, cy: 1, cw: 1, ch: 1 },
        { cx: 0, cy: 2, cw: 1, ch: 1 },
        { cx: 1, cy: 2, cw: 1, ch: 1 },
      ];
      const blocks = Math.ceil(n / pattern.length);
      const totalRows = blocks * blockRows;

      const totalGapX = gap * (C + 1);
      const totalGapY = gap * (totalRows + 1);
      const cellW = Math.floor((W - totalGapX) / C);
      const cellH = Math.floor((H - totalGapY) / totalRows);

      for (let i = 0; i < n; i++) {
        const blockIdx = Math.floor(i / pattern.length);
        const within = i % pattern.length;
        const p = pattern[within];
        const x = gap + p.cx * (cellW + gap);
        const y = gap + (p.cy + blockIdx * blockRows) * (cellH + gap);
        const w = p.cw * cellW + (p.cw - 1) * gap;
        const h = p.ch * cellH + (p.ch - 1) * gap;
        placements.push({ x, y, w, h, r: 0 });
      }
      return placements;
    }

    // Default: free grid with custom columns
    const C = Math.max(1, cols);
    const R = Math.ceil(n / C);
    const totalGapX = gap * (C + 1);
    const totalGapY = gap * (R + 1);
    const cellW = Math.floor((W - totalGapX) / C);
    const cellH = Math.floor((H - totalGapY) / R);

    for (let idx = 0; idx < n; idx++) {
      const c = idx % C;
      const r = Math.floor(idx / C);
      const x = gap + c * (cellW + gap);
      const y = gap + r * (cellH + gap);
      placements.push({ x, y, w: cellW, h: cellH, r: 0 });
    }
    return placements;
  }

  /* -------------------- Drawing helpers -------------------- */
  function drawImagesToContext(ctx, W, H, list) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    if (!list.length) return;

    const places = computePlacements({ W, H, n: list.length });
    const rxCap = (w, h) => Math.min(radius, w / 2, h / 2);

    places.forEach((rect, idx) => {
      const im = list[idx];
      const { x, y, w, h } = rect;

      const img = new Image();
      img.src = im.src;

      img.onload = () => {
        ctx.save();
        roundRect(ctx, x, y, w, h, rxCap(w, h));
        ctx.clip();

        const iw = img.width;
        const ih = img.height;
        if (fit === "contain") {
          const s = Math.min(w / iw, h / ih);
          const dw = Math.round(iw * s);
          const dh = Math.round(ih * s);
          const dx = Math.round(x + (w - dw) / 2);
          const dy = Math.round(y + (h - dh) / 2);
          ctx.drawImage(img, dx, dy, dw, dh);
        } else {
          const s = Math.max(w / iw, h / ih);
          const dw = Math.round(iw * s);
          const dh = Math.round(ih * s);
          const dx = Math.round(x + (w - dw) / 2);
          const dy = Math.round(y + (h - dh) / 2);
          ctx.drawImage(img, dx, dy, dw, dh);
        }
        ctx.restore();
      };

      img.onerror = () => {
        ctx.save();
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        roundRect(ctx, x, y, w, h, rxCap(w, h));
        ctx.fill();
        ctx.restore();
      };
    });
  }

  async function drawImagesToContextSequential(ctx, W, H, list) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    if (!list.length) return;

    const places = computePlacements({ W, H, n: list.length });
    const rxCap = (w, h) => Math.min(radius, w / 2, h / 2);

    for (let idx = 0; idx < list.length; idx++) {
      const im = list[idx];
      const { x, y, w, h } = places[idx];
      ctx.save();
      roundRect(ctx, x, y, w, h, rxCap(w, h));
      ctx.clip();

      const img = new Image();
      img.src = im.src;
      try {
        await img.decode();
        const iw = img.width;
        const ih = img.height;
        if (fit === "contain") {
          const s = Math.min(w / iw, h / ih);
          const dw = Math.round(iw * s);
          const dh = Math.round(ih * s);
          const dx = Math.round(x + (w - dw) / 2);
          const dy = Math.round(y + (h - dh) / 2);
          ctx.drawImage(img, dx, dy, dw, dh);
        } else {
          const s = Math.max(w / iw, h / ih);
          const dw = Math.round(iw * s);
          const dh = Math.round(ih * s);
          const dx = Math.round(x + (w - dw) / 2);
          const dy = Math.round(y + (h - dh) / 2);
          ctx.drawImage(img, dx, dy, dw, dh);
        }
      } catch {
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(x, y, w, h);
      } finally {
        ctx.restore();
      }
    }
  }

  /* -------------------- Preview draw -------------------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = PREVIEW_W;
    canvas.height = PREVIEW_H;
    const ctx = canvas.getContext("2d");
    drawImagesToContext(ctx, PREVIEW_W, PREVIEW_H, images);
  }, [images, cols, gap, radius, bg, fit, layoutMode]);

  /* -------------------- Selection + actions -------------------- */
  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setEmptyOverride(false); // user is actively selecting
  };

  const selectAll = () => {
    setSelectedIds(new Set(allImages.map((i) => i.id)));
    setEmptyOverride(false);
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setEmptyOverride(true); // keep preview empty
  };

  const doShuffle = () => setShuffleSeed((s) => (s + 1) | 0);

  const onCategoryChange = (e) => {
    setCategory(e.target.value);
    setSelectedIds(new Set());
    setEmptyOverride(false); // reset to friendly "show all" for new category
  };

  /* -------------------- Export -------------------- */
  const exportPNG = async () => {
    const W = 2400;
    const H = 1600;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const list = images.length ? images : allImages;
    await drawImagesToContextSequential(ctx, W, H, list);

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "collage.png";
    a.click();
  };

  /* -------------------- UI -------------------- */
  const isGridLike = layoutMode === "grid";

  return (
    <section className="mt-10">
      <h2 className="text-2xl font-semibold">Collage Builder</h2>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Controls */}
        <div className="lg:col-span-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4">
          {/* Category + selection actions */}
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-neutral-700 dark:text-neutral-300">Category</span>
            <select
              value={category}
              onChange={onCategoryChange}
              className="px-3 py-2 rounded-xl border bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button
              onClick={selectAll}
              className="px-3 py-2 rounded-xl border text-sm border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-2"
              title="Select all images in this category"
            >
              <CheckSquare className="size-4" /> Select All
            </button>
            <button
              onClick={clearSelection}
              className="px-3 py-2 rounded-xl border text-sm border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              Clear
            </button>
          </div>

          {/* Layout mode */}
          <div className="mt-4">
            <div className="text-sm text-neutral-700 dark:text-neutral-300 mb-2">Layout</div>
            <div className="flex flex-wrap gap-2">
              <ModeChip active={layoutMode === "grid"} onClick={() => setLayoutMode("grid")}>
                Grid
              </ModeChip>
              <ModeChip active={layoutMode === "2x2"} onClick={() => setLayoutMode("2x2")}>
                2×2
              </ModeChip>
              <ModeChip active={layoutMode === "3x3"} onClick={() => setLayoutMode("3x3")}>
                3×3
              </ModeChip>
              <ModeChip active={layoutMode === "1x3"} onClick={() => setLayoutMode("1x3")}>
                1×3
              </ModeChip>
              <ModeChip active={layoutMode === "3x1"} onClick={() => setLayoutMode("3x1")}>
                3×1
              </ModeChip>
              <ModeChip active={layoutMode === "mosaic"} onClick={() => setLayoutMode("mosaic")}>
                Mosaic
              </ModeChip>
            </div>
          </div>

          {/* Layout sliders */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Labeled
              number
              label={isGridLike ? "Columns" : "Columns (fixed in preset)"}
              value={isGridLike ? cols : (layoutMode === "2x2" ? 2 : layoutMode === "3x3" ? 3 : layoutMode === "1x3" ? 3 : layoutMode === "3x1" ? 1 : cols)}
              setValue={isGridLike ? setCols : () => {}}
              min={isGridLike ? 1 : (layoutMode === "3x1" ? 1 : 3)}
              max={isGridLike ? 8 : (layoutMode === "3x1" ? 1 : 3)}
              disabled={!isGridLike}
            />
            <Labeled number label="Gap" value={gap} setValue={setGap} min={0} max={64} />
            <Labeled number label="Corner radius" value={radius} setValue={setRadius} min={0} max={64} />
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-neutral-700 dark:text-neutral-300">Background</span>
              <input
                type="color"
                value={bg}
                onChange={(e) => setBg(e.target.value)}
                className="h-8 w-10 rounded bg-transparent"
                title="Background color"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-neutral-700 dark:text-neutral-300">Fit</span>
              <div className="flex gap-2">
                <ToggleChip active={fit === "cover"} onClick={() => setFit("cover")}>
                  cover
                </ToggleChip>
                <ToggleChip active={fit === "contain"} onClick={() => setFit("contain")}>
                  contain
                </ToggleChip>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              onClick={doShuffle}
              className="px-3 py-2 rounded-xl border text-sm border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-2"
            >
              <Shuffle className="size-4" />
              Shuffle
            </button>
            <button
              onClick={exportPNG}
              className="px-3 py-2 rounded-xl bg-neutral-900 text-white text-sm inline-flex items-center gap-2 hover:bg-black dark:bg-white dark:text-black dark:hover:bg-neutral-100"
            >
              <Download className="size-4" />
              Export PNG
            </button>
          </div>

          {/* Image picker grid (with selection) */}
          <div className="mt-4 max-h-[360px] overflow-auto pr-1 grid grid-cols-3 sm:grid-cols-4 gap-2">
            {allImages.map((im) => {
              const checked = selectedIds.has(im.id);
              return (
                <button
                  key={im.id}
                  className={[
                    "relative aspect-[4/3] rounded-lg overflow-hidden border",
                    checked
                      ? "border-blue-500 ring-2 ring-blue-500/30"
                      : "border-neutral-200 dark:border-neutral-800",
                  ].join(" ")}
                  onClick={() => toggleSelect(im.id)}
                  title={checked ? "Unselect" : "Select"}
                >
                  <img src={im.src} alt={im.name} className="w-full h-full object-cover" />
                  <div
                    className={[
                      "absolute top-1 right-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                      checked ? "bg-blue-600 text-white" : "bg-black/40 text-white",
                    ].join(" ")}
                  >
                    {checked ? "Selected" : "Pick"}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Preview */}
        <div className="lg:col-span-3">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-3">
            <div className="text-sm text-neutral-600 dark:text-neutral-400 mb-2">
              Live Preview (export size is higher resolution)
            </div>
            <div className="w-full overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800">
              <canvas
                ref={canvasRef}
                style={{ width: "100%", height: "auto", display: "block" }}
                width={PREVIEW_W}
                height={PREVIEW_H}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- small helpers ---------- */

function ModeChip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={[
        "px-2.5 py-1.5 rounded-full text-xs border",
        active
          ? "bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-black dark:border-white"
          : "bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function ToggleChip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={[
        "px-2.5 py-1 rounded-full text-xs border",
        active
          ? "bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-black dark:border-white"
          : "bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function Labeled({ label, value, setValue, min, max, number = false, disabled = false }) {
  return (
    <label className="flex items-center justify-between gap-3 opacity-100">
      <span className="text-sm text-neutral-700 dark:text-neutral-300">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => setValue(number ? +e.target.value : e.target.value)}
          className="w-40 accent-neutral-800 dark:accent-neutral-200"
          disabled={disabled}
        />
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => setValue(number ? +e.target.value : e.target.value)}
          className="w-16 px-2 py-1 rounded-md border bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-sm"
          disabled={disabled}
        />
      </div>
    </label>
  );
}
