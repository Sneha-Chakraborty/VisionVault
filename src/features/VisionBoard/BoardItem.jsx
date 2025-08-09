// src/features/VisionBoard/BoardItem.jsx
import React, { useEffect, useRef, useState } from "react";

export default function BoardItem({
  it,
  onDrag,
  onResize,
  onRotate,
  onEditText,
  onRemove,
}) {
  const ref = useRef(null);

  // ---- DRAG ----
  const dragActive = useRef(false);
  const dragLast = useRef({ x: 0, y: 0 });

  const startDrag = (clientX, clientY) => {
    dragActive.current = true;
    dragLast.current = { x: clientX, y: clientY };
  };
  const moveDrag = (clientX, clientY) => {
    if (!dragActive.current) return;
    const dx = clientX - dragLast.current.x;
    const dy = clientY - dragLast.current.y;
    dragLast.current = { x: clientX, y: clientY };
    onDrag(it.id, dx, dy);
  };
  const endDrag = () => {
    dragActive.current = false;
  };

  // ---- RESIZE (bottom-right handle) ----
  const resizeActive = useRef(false);
  const resizeLast = useRef({ x: 0, y: 0 });

  const startResize = (clientX, clientY) => {
    resizeActive.current = true;
    resizeLast.current = { x: clientX, y: clientY };
  };
  const moveResize = (clientX, clientY) => {
    if (!resizeActive.current) return;
    const dx = clientX - resizeLast.current.x;
    const dy = clientY - resizeLast.current.y;
    resizeLast.current = { x: clientX, y: clientY };
    onResize(it.id, dx, dy);
  };
  const endResize = () => {
    resizeActive.current = false;
  };

  // ---- ROTATE (top-right handle) ----
  const rotActive = useRef(null); // { cx, cy } or null
  const rotLastAng = useRef(0);

  const startRotate = (clientX, clientY) => {
    const rect = ref.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    rotActive.current = { cx, cy };
    rotLastAng.current = Math.atan2(clientY - cy, clientX - cx);
  };
  const moveRotate = (clientX, clientY) => {
    if (!rotActive.current) return;
    const { cx, cy } = rotActive.current;
    const ang = Math.atan2(clientY - cy, clientX - cx);
    const deltaRad = ang - rotLastAng.current;
    rotLastAng.current = ang;
    onRotate(it.id, (deltaRad * 180) / Math.PI);
  };
  const endRotate = () => {
    rotActive.current = null;
  };

  // ---- Global listeners so pointer can leave element safely ----
  useEffect(() => {
    const onMouseMove = (e) => {
      if (dragActive.current) moveDrag(e.clientX, e.clientY);
      if (resizeActive.current) moveResize(e.clientX, e.clientY);
      if (rotActive.current) moveRotate(e.clientX, e.clientY);
    };
    const onMouseUp = () => {
      endDrag();
      endResize();
      endRotate();
    };
    const onTouchMove = (e) => {
      const t = e.touches[0];
      if (!t) return;
      if (dragActive.current) moveDrag(t.clientX, t.clientY);
      if (resizeActive.current) moveResize(t.clientX, t.clientY);
      if (rotActive.current) moveRotate(t.clientX, t.clientY);
    };
    const onTouchEnd = () => {
      endDrag();
      endResize();
      endRotate();
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [it.id, onDrag, onResize, onRotate]);

  // ---- Editing helpers for text ----
  const textareaRef = useRef(null);
  useEffect(() => {
    if (it.type === "text" && it.editing && textareaRef.current) {
      textareaRef.current.focus();
      // place caret at end
      const el = textareaRef.current;
      const len = el.value?.length ?? 0;
      el.setSelectionRange?.(len, len);
    }
  }, [it.type, it.editing]);

  // Click-away to finish editing (only when currently editing)
  useEffect(() => {
    if (!(it.type === "text" && it.editing)) return;
    const onDocMouseDown = (e) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target)) {
        // Commit and exit editing
        onEditText(it.id, { editing: false });
      }
    };
    document.addEventListener("mousedown", onDocMouseDown);
    document.addEventListener("touchstart", onDocMouseDown, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onDocMouseDown);
      document.removeEventListener("touchstart", onDocMouseDown);
    };
  }, [it.type, it.editing, it.id, onEditText]);

  const style = {
    position: "absolute",
    left: it.x,
    top: it.y,
    width: it.w,
    height: it.h,
    transform: `rotate(${it.r || 0}deg)`,
    touchAction: "none",
  };

  return (
    <div
      ref={ref}
      className="group select-none"
      style={style}
      onMouseDown={(e) => {
        startDrag(e.clientX, e.clientY);
        e.stopPropagation();
      }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (!t) return;
        startDrag(t.clientX, t.clientY);
        e.stopPropagation();
      }}
      // Double-click to re-enter edit mode for text items
      onDoubleClick={() => {
        if (it.type === "text" && !it.editing) onEditText(it.id, { editing: true });
      }}
    >
      {/* Floating controls */}
      <div className="absolute -top-9 left-0 flex items-center gap-2 text-xs opacity-0 group-hover:opacity-100 transition">
        <div className="px-2 py-1 rounded bg-white/90 dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300">
          Drag
        </div>

        {it.type === "text" && (
          <>
            {/* Text color */}
            <input
              type="color"
              aria-label="Text color"
              value={it.color || "#111827"}
              onChange={(e) => onEditText(it.id, { color: e.target.value })}
              onMouseDown={(e) => e.stopPropagation()}
              className="h-6 w-6 rounded border border-neutral-200 dark:border-neutral-700 bg-transparent"
              title="Text color"
            />
            {/* Font size */}
            <input
              type="number"
              aria-label="Font size"
              min={8}
              max={200}
              value={it.size ?? 32}
              onChange={(e) =>
                onEditText(it.id, {
                  size: Math.max(8, Math.min(200, Number(e.target.value) || 0)),
                })
              }
              onMouseDown={(e) => e.stopPropagation()}
              className="w-16 px-1 py-0.5 rounded border bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200"
              title="Font size"
            />
          </>
        )}

        <button
          onClick={() => onRemove(it.id)}
          className="px-2 py-1 rounded bg-white/90 dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-800"
          title="Remove"
        >
          Remove
        </button>
      </div>

      {/* Content */}
      {it.type === "image" ? (
        <div className="w-full h-full rounded-xl overflow-hidden shadow-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900">
          <img src={it.src} alt="" className="w-full h-full object-cover" draggable={false} />
        </div>
      ) : it.type === "text" ? (
        it.editing ? (
          // EDIT MODE — white card with textarea
          <div className="w-full h-full rounded-xl border bg-white dark:bg-white shadow-md">
            <textarea
              ref={textareaRef}
              value={it.text}
              onChange={(e) => onEditText(it.id, e.target.value)}
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              placeholder="Type your text…"
              className="w-full h-full rounded-xl bg-transparent p-3 outline-none"
              style={{
                color: "#111827",
                fontSize: (it.size ?? 32) + "px",
                fontFamily: it.font || "ui-sans-serif, system-ui, -apple-system",
                lineHeight: 1.2,
                resize: "none",
              }}
            />
          </div>
        ) : (
          // DISPLAY MODE — transparent background, draws over the board
          <div
            className="w-full h-full rounded-xl border border-transparent"
            style={{
              color: it.color || "#111827",
              fontSize: (it.size ?? 32) + "px",
              fontFamily: it.font || "ui-sans-serif, system-ui, -apple-system",
              lineHeight: 1.2,
              whiteSpace: "pre-wrap",
              overflow: "hidden",
              padding: "4px 6px",
            }}
          >
            {it.text || ""}
          </div>
        )
      ) : null}

      {/* Resize handle */}
      <div
        onMouseDown={(e) => {
          startResize(e.clientX, e.clientY);
          e.stopPropagation();
        }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (!t) return;
          startResize(t.clientX, t.clientY);
          e.stopPropagation();
        }}
        className="absolute -bottom-3 -right-3 h-6 w-6 rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 grid place-items-center shadow cursor-se-resize"
        title="Resize"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path d="M21 3v6h-2V6.41l-5.29 5.3-1.42-1.42 5.3-5.29H15V3h6zM3 21v-6h2v2.59l5.29-5.3 1.42 1.42-5.3 5.29H9v2H3z" />
        </svg>
      </div>

      {/* Rotate handle */}
      <div
        onMouseDown={(e) => {
          startRotate(e.clientX, e.clientY);
          e.stopPropagation();
        }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (!t) return;
          startRotate(t.clientX, t.clientY);
          e.stopPropagation();
        }}
        className="absolute -top-6 right-1 h-6 px-2 rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 grid place-items-center shadow text-xs cursor-alias"
        title="Rotate"
      >
        ⟲
      </div>
    </div>
  );
}
