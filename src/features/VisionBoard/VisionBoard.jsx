// src/features/VisionBoard/VisionBoard.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Download } from "lucide-react";
import BoardItem from "./BoardItem";
import { LS_KEYS } from "../../lib/storage";
import { roundRect, wrapText } from "../../lib/utils";

/**
 * VisionBoard — free-form board with images & plain text.
 * Props:
 *  - categories: string[] (include "All")
 *  - imagesByCategory: Map<string, {id, name, src, categories}[]>
 */
export default function VisionBoard({ categories, imagesByCategory }) {
  // board background color (user controlled)
  const [palette, setPalette] = useState({ bg: "#fafaf9" });
  const [category, setCategory] = useState("All");

  // Store lightweight board items: images keep only imageId (no base64 duplication)
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(LS_KEYS.board)) || [];
    } catch {
      return [];
    }
  });

  // Export mode: free-form by default (unchecked = vision board). When checked → collage grid.
  const [fillOnExport, setFillOnExport] = useState(false);

  // Refs
  const viewportRef = useRef(null); // outer scrollable viewport
  const nextPosRef = useRef(0);     // staggers new items to avoid overlap

  // Persist safely (avoid white-screen if quota exceeded)
  useEffect(() => {
    try {
      localStorage.setItem(LS_KEYS.board, JSON.stringify(items));
    } catch (e) {
      console.warn("Failed to persist board (quota?)", e);
    }
  }, [items]);

  // Migrate any legacy "note" items to transparent "text" once
  useEffect(() => {
    setItems((prev) =>
      prev.map((it) =>
        it.type === "note"
          ? {
              ...it,
              type: "text",
              color: it.color || "#111827",
              size: it.size || 28,
              font: it.font || "ui-sans-serif, system-ui, -apple-system",
              editing: false,
            }
          : it
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Build lookup of all images by id (from "All")
  const allImages = imagesByCategory.get("All") || [];
  const imagesById = useMemo(
    () => Object.fromEntries(allImages.map((im) => [im.id, im])),
    [allImages]
  );

  // Resolve src for image items only at render/export time
  const itemsResolved = useMemo(
    () =>
      items.map((it) =>
        it.type === "image" ? { ...it, src: imagesById[it.imageId]?.src || "" } : it
      ),
    [items, imagesById]
  );

  // ---- Viewport size helper (visible area) ----
  const viewportSize = () => {
    const w = viewportRef.current?.clientWidth || 960;
    const h = viewportRef.current?.clientHeight || 640;
    return { w, h };
  };

  // ---- Dynamic inner workspace size (so scrollbars appear as needed) ----
  const [workspace, setWorkspace] = useState({ w: 2000, h: 1500 }); // starting canvas
  useEffect(() => {
    const compute = () => {
      const { w: vw, h: vh } = viewportSize();
      const pad = 200;

      if (!itemsResolved.length) {
        setWorkspace({
          w: Math.max(1200, vw),
          h: Math.max(900, vh),
        });
        return;
      }

      const maxX = itemsResolved.reduce((m, it) => Math.max(m, it.x + it.w), vw);
      const maxY = itemsResolved.reduce((m, it) => Math.max(m, it.y + it.h), vh);

      setWorkspace({
        w: Math.max(maxX + pad, vw),
        h: Math.max(maxY + pad, vh),
      });
    };

    compute();
    const onResize = () => compute();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [itemsResolved]);

  // Clamp movement/resize inside the workspace
  const clampXY = (x, y, w, h) => ({
    x: Math.max(0, Math.min(x, workspace.w - w)),
    y: Math.max(0, Math.min(y, workspace.h - h)),
  });

  const imageIdsOnBoard = (list) =>
    new Set(list.filter((i) => i.type === "image").map((i) => i.imageId));

  // ---------- Adders ----------
  const addImageItem = (img) => {
    const onBoard = imageIdsOnBoard(items);
    if (onBoard.has(img.id)) return;

    // initial placement within the visible viewport in a neat grid
    const { w: VW } = viewportSize();
    const gap = 24;
    const baseW = 260;
    const baseH = Math.round(baseW * 0.75);
    const cols = Math.max(1, Math.floor((VW - gap) / (baseW + gap)));
    const i = nextPosRef.current++;
    const x = gap + (i % cols) * (baseW + gap);
    const y = gap + Math.floor(i / cols) * (baseH + gap);

    setItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID?.() || Math.random().toString(36).slice(2),
        type: "image",
        imageId: img.id,
        x,
        y,
        w: baseW,
        h: baseH,
        r: 0,
      },
    ]);
  };

  const addAllFromCategory = () => {
    const imgs = imagesByCategory.get(category) || [];
    if (!imgs.length) return;

    const onBoard = imageIdsOnBoard(items);
    const newOnes = imgs.filter((im) => !onBoard.has(im.id));
    if (!newOnes.length) return;

    const { w: VW } = viewportSize();
    const gap = 24;
    const baseW = 240;
    const baseH = Math.round(baseW * 0.75);
    const cols = Math.max(1, Math.floor((VW - gap) / (baseW + gap)));

    setItems((prev) => {
      const start = nextPosRef.current;
      const newItems = newOnes.map((img, idx) => {
        const i = start + idx;
        const x = gap + (i % cols) * (baseW + gap);
        const y = gap + Math.floor(i / cols) * (baseH + gap);
        return {
          id: crypto.randomUUID?.() || Math.random().toString(36).slice(2),
          type: "image",
          imageId: img.id,
          x,
          y,
          w: baseW,
          h: baseH,
          r: 0,
        };
      });
      nextPosRef.current += newOnes.length;
      return [...prev, ...newItems];
    });

    setTimeout(autoArrange, 0);
  };

  // Add plain TEXT (white editor first; click-away to commit)
  const addNote = () =>
    setItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID?.() || Math.random().toString(36).slice(2),
        type: "text",
        text: "",
        x: 120,
        y: 120,
        w: 360, // editing box width
        h: 100, // editing box height
        r: 0,
        color: "#111827", // default text color
        size: 32,        // px
        font: "ui-sans-serif, system-ui, -apple-system",
        editing: true,   // start in edit mode
      },
    ]);

  // ---------- Edits (per-move deltas from BoardItem) ----------
  const onDrag = (id, dx, dy) =>
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const nx = it.x + dx;
        const ny = it.y + dy;
        const c = clampXY(nx, ny, it.w, it.h);
        return { ...it, x: c.x, y: c.y };
      })
    );

  const onResize = (id, dw, dh) =>
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const w = Math.max(120, Math.min(it.w + dw, 1600));
        const h = Math.max(80, Math.min(it.h + dh, 1200));
        const c = clampXY(it.x, it.y, w, h);
        return { ...it, x: c.x, y: c.y, w, h };
      })
    );

  const onRotate = (id, dr) =>
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, r: (it.r || 0) + dr } : it)));

  // onEditText supports both string (text only) and partial object merges (color/size/font/editing)
  const onEditText = (id, payload) =>
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        if (typeof payload === "string") return { ...it, text: payload };
        return { ...it, ...payload };
      })
    );

  const removeItem = (id) => setItems((prev) => prev.filter((it) => it.id !== id));
  const clearBoard = () => setItems([]);

  // ---------- Layout helpers ----------
  const autoArrange = () => {
    const { w: VW, h: VH } = viewportSize(); // arrange to fit the visible viewport neatly
    const gap = 24;
    const n = itemsResolved.length || 1;
    const cols = Math.max(1, Math.ceil(Math.sqrt(n)));
    const rows = Math.max(1, Math.ceil(n / cols));
    const cellW = Math.floor((VW - gap * (cols + 1)) / cols);
    const cellH = Math.floor((VH - gap * (rows + 1)) / rows);

    setItems((prev) =>
      prev.map((it, idx) => {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const x = gap + c * (cellW + gap);
        const y = gap + r * (cellH + gap);
        return { ...it, x, y, w: cellW, h: cellH, r: 0 };
      })
    );
  };

  const randomizeLayout = () => {
    const { w: WW, h: WH } = workspace;
    const pad = 16;

    setItems((prev) =>
      prev.map((it) => {
        const isText = it.type === "text";
        const minW = isText ? 220 : 200;
        const maxW = isText ? 420 : 360;
        const w = Math.round(minW + Math.random() * (maxW - minW));
        const h = isText ? Math.round(w * 0.4) : Math.round(w * 0.75);
        const x = Math.max(pad, Math.round(Math.random() * (WW - w - pad)));
        const y = Math.max(pad, Math.round(Math.random() * (WH - h - pad)));
        const r = isText ? 0 : Math.round((Math.random() - 0.5) * 10);
        return { ...it, x, y, w, h, r };
      })
    );
  };

  // ---------- Export (free-form or collage) ----------
  const exportPNG = async () => {
    const W = 2400, H = 1600;
    const gap = 40;

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    if (!itemsResolved.length) {
      const aEmpty = document.createElement("a");
      aEmpty.href = canvas.toDataURL("image/png");
      aEmpty.download = "vision-board.png";
      aEmpty.click();
      return;
    }

    let placements = [];
    if (fillOnExport) {
      // Collage grid over the PNG
      const n = itemsResolved.length;
      const cols = Math.max(1, Math.ceil(Math.sqrt(n)));
      const rows = Math.max(1, Math.ceil(n / cols));
      const cellW = Math.floor((W - gap * (cols + 1)) / cols);
      const cellH = Math.floor((H - gap * (rows + 1)) / rows);

      placements = itemsResolved.map((it, idx) => {
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        const x = gap + c * (cellW + gap);
        const y = gap + r * (cellH + gap);
        return { ...it, x, y, w: cellW, h: cellH, r: 0 };
      });
    } else {
      // Preserve current layout (scaled to fit PNG)
      const minX = Math.min(...itemsResolved.map((it) => it.x));
      const minY = Math.min(...itemsResolved.map((it) => it.y));
      const maxX = Math.max(...itemsResolved.map((it) => it.x + it.w));
      const maxY = Math.max(...itemsResolved.map((it) => it.y + it.h));
      const contentW = Math.max(1, maxX - minX);
      const contentH = Math.max(1, maxY - minY);
      const scale = Math.min((W - 2 * gap) / contentW, (H - 2 * gap) / contentH);

      placements = itemsResolved.map((it) => ({
        ...it,
        x: Math.round((it.x - minX) * scale + gap),
        y: Math.round((it.y - minY) * scale + gap),
        w: Math.round(it.w * scale),
        h: Math.round(it.h * scale),
      }));
    }

    // Draw
    for (const it of placements) {
      ctx.save();
      ctx.translate(it.x + it.w / 2, it.y + it.h / 2);
      ctx.rotate(((it.r || 0) * Math.PI) / 180);

      if (it.type === "image") {
        const img = new Image();
        img.src = it.src;
        await img.decode();
        roundRect(ctx, -it.w / 2, -it.h / 2, it.w, it.h, 16);
        ctx.clip();
        const s = Math.max(it.w / img.width, it.h / img.height);
        ctx.drawImage(
          img,
          -Math.round((img.width * s) / 2),
          -Math.round((img.height * s) / 2),
          Math.round(img.width * s),
          Math.round(img.height * s)
        );
      } else if (it.type === "text") {
        // Transparent styled text
        const size = Math.max(10, Math.min(200, it.size || 32));
        const font = it.font || "ui-sans-serif, system-ui, -apple-system";
        ctx.fillStyle = it.color || "#111827";
        ctx.font = `${size}px ${font}`;
        wrapText(ctx, it.text || "", -it.w / 2 + 4, -it.h / 2 + size, it.w - 8, size * 1.2);
      }

      ctx.restore();
    }

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "vision-board.png";
    a.click();
  };

  const imgs = imagesByCategory.get(category) || [];

  return (
    <section className="mt-10">
      <h2 className="text-2xl font-semibold">Vision Board</h2>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Canvas + controls */}
        <div className="lg:col-span-3">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-3">
            <div className="flex items-center justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm text-neutral-700 dark:text-neutral-300">Background</span>
                <input
                  type="color"
                  value={palette.bg}
                  onChange={(e) => setPalette({ bg: e.target.value })}
                  className="h-8 w-10 rounded bg-transparent"
                  title="Board background color"
                />
                <label className="flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300">
                  <input
                    type="checkbox"
                    checked={fillOnExport}
                    onChange={(e) => setFillOnExport(e.target.checked)}
                  />
                  <span>Fill canvas on export (collage)</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={addNote}
                  className="px-3 py-1.5 rounded-xl border text-sm border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  Add Text
                </button>
                <button
                  onClick={autoArrange}
                  className="px-3 py-1.5 rounded-xl border text-sm border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  Auto arrange
                </button>
                <button
                  onClick={randomizeLayout}
                  className="px-3 py-1.5 rounded-xl border text-sm border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  Randomize layout
                </button>
                <button
                  onClick={clearBoard}
                  className="px-3 py-1.5 rounded-xl border text-sm border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  Clear
                </button>
                  <button
                    onClick={exportPNG}
                    className="px-3 py-1.5 rounded-xl border text-sm border-neutral-200 dark:border-neutral-800 bg-neutral-900 text-white flex items-center gap-2 hover:bg-black dark:bg-neutral-800 dark:hover:bg-neutral-700"
                  >
                    <Download className="size-4" /> Export PNG
                  </button>

              </div>
            </div>
          </div>

          {/* Scrollable viewport */}
          <div
            ref={viewportRef}
            className="mt-3 relative rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-auto"
            style={{ background: palette.bg, width: "100%", height: "640px" }}
          >
            {/* Inner workspace grows with content so scrollbars appear */}
            <div
              style={{
                position: "relative",
                width: `${workspace.w}px`,
                height: `${workspace.h}px`,
              }}
            >
              {itemsResolved.map((it) => (
                <BoardItem
                  key={it.id}
                  it={it}
                  onDrag={onDrag}
                  onResize={onResize}
                  onRotate={onRotate}
                  onEditText={onEditText}
                  onRemove={removeItem}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Picker column */}
        <div className="lg:col-span-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4">
          <div className="flex items-center gap-3 text-sm">
            <span className="text-neutral-700 dark:text-neutral-300">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              onClick={addAllFromCategory}
              className="px-3 py-2 rounded-xl border text-sm border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              Add All
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-2 max-h:[580px] max-h-[580px] overflow-auto pr-1">
            {imgs.map((im) => (
              <button
                key={im.id}
                onClick={() => addImageItem(im)}
                className="relative aspect-[4/3] rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
                title="Add to board"
              >
                <img src={im.src} alt={im.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 opacity-0 hover:opacity-100 transition bg-black/20 grid place-items-center text-white text-xs">
                  Add
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
