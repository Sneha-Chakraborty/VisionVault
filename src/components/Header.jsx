import React, { useEffect, useRef, useState } from "react";
import { Images, LayoutGrid, Wand2, Upload, Search, X, Sun, Moon, Monitor } from "lucide-react";

/**
 * Header
 *
 * Props:
 * - activeTab: "gallery" | "collage" | "board"
 * - setActiveTab: (tab) => void
 * - query: string
 * - setQuery: (q) => void
 * - onFilesSelected?: (FileList | File[]) => void
 * - themeMode?: "light" | "dark" | "system"        // optional (if you want the toggle here)
 * - setThemeMode?: (mode) => void                   // optional
 */
export default function Header({
  activeTab,
  setActiveTab,
  query,
  setQuery,
  onFilesSelected,
  themeMode,
  setThemeMode,
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  // Global drag-and-drop (window-level) so users can drop files anywhere.
  useEffect(() => {
    const onDragOver = (e) => {
      if (hasFiles(e)) {
        e.preventDefault();
        setDragging(true);
      }
    };
    const onDragLeave = (e) => {
      // only hide when leaving the window
      if (e.relatedTarget === null) setDragging(false);
    };
    const onDrop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setDragging(false);
      const fl = e.dataTransfer?.files;
      if (fl && fl.length && onFilesSelected) onFilesSelected(fl);
    };

    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [onFilesSelected]);

  const pickFiles = () => inputRef.current?.click();

  const handlePick = (e) => {
    const fl = e.target.files;
    if (fl && fl.length && onFilesSelected) onFilesSelected(fl);
    e.target.value = ""; // allow picking same files again
  };

  return (
    <>
      {/* Sticky header bar */}
      <header className="sticky top-0 z-40 backdrop-blur bg-white/70 dark:bg-neutral-900/60 border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand + Tabs */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-2xl bg-black text-white grid place-items-center font-bold">
                VV
              </div>
              <div className="text-lg sm:text-xl font-semibold tracking-tight">
                VisionVault
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-1">
              <Tab
                icon={<Images className="size-4" />}
                label="Gallery"
                active={activeTab === "gallery"}
                onClick={() => setActiveTab("gallery")}
              />
              <Tab
                icon={<LayoutGrid className="size-4" />}
                label="Collage"
                active={activeTab === "collage"}
                onClick={() => setActiveTab("collage")}
              />
              <Tab
                icon={<Wand2 className="size-4" />}
                label="Vision Board"
                active={activeTab === "board"}
                onClick={() => setActiveTab("board")}
              />
            </nav>
          </div>

          {/* Right: Search + Upload (+ Theme) */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl border bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800">
              <Search className="size-4 text-neutral-500 dark:text-neutral-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by file name…"
                className="outline-none text-sm min-w-[14rem] bg-transparent placeholder-neutral-400 dark:placeholder-neutral-500"
              />
              {query?.length ? (
                <button
                  title="Clear"
                  onClick={() => setQuery("")}
                  className="text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>

            {typeof setThemeMode === "function" && (
              <ThemeSwitch mode={themeMode ?? "system"} setMode={setThemeMode} />
            )}

            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handlePick}
            />
            <button
              onClick={pickFiles}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-neutral-900 text-white text-sm hover:bg-black dark:bg-white dark:text-black dark:hover:bg-neutral-100"
              title="Upload images"
            >
              <Upload className="size-4" />
              <span className="hidden sm:inline">Upload</span>
            </button>
          </div>
        </div>

        {/* Mobile tabs */}
        <div className="md:hidden border-t border-neutral-200 dark:border-neutral-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center gap-2">
            <Tab
              compact
              icon={<Images className="size-4" />}
              label="Gallery"
              active={activeTab === "gallery"}
              onClick={() => setActiveTab("gallery")}
            />
            <Tab
              compact
              icon={<LayoutGrid className="size-4" />}
              label="Collage"
              active={activeTab === "collage"}
              onClick={() => setActiveTab("collage")}
            />
            <Tab
              compact
              icon={<Wand2 className="size-4" />}
              label="Board"
              active={activeTab === "board"}
              onClick={() => setActiveTab("board")}
            />

            {/* Mobile theme switch (if provided) */}
            {typeof setThemeMode === "function" && (
              <div className="ml-auto">
                <ThemeSwitch mode={themeMode ?? "system"} setMode={setThemeMode} compact />
              </div>
            )}
          </div>

          {/* Mobile search */}
          <div className="px-4 pb-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl border bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800">
              <Search className="size-4 text-neutral-500 dark:text-neutral-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by file name…"
                className="outline-none text-sm w-full bg-transparent placeholder-neutral-400 dark:placeholder-neutral-500"
              />
              {query?.length ? (
                <button
                  title="Clear"
                  onClick={() => setQuery("")}
                  className="text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {/* Global drop overlay */}
      {dragging && (
        <div
          className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm grid place-items-center"
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const fl = e.dataTransfer?.files;
            if (fl && fl.length && onFilesSelected) onFilesSelected(fl);
          }}
          onDragOver={(e) => e.preventDefault()}
        >
          <div className="rounded-2xl border-2 border-dashed border-white/70 bg-white/10 px-6 py-8 text-white text-center max-w-sm">
            <div className="text-lg font-medium mb-1">Drop images to upload</div>
            <div className="text-sm text-white/80">
              JPG, PNG, GIF, WebP — multiple files supported
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Tab({ icon, label, active, onClick, compact = false }) {
  return (
    <button
      onClick={onClick}
      className={[
        "inline-flex items-center gap-2 rounded-xl",
        compact ? "px-2.5 py-1.5 text-sm" : "px-3 py-2 text-sm",
        active
          ? "bg-neutral-900 text-white dark:bg-white dark:text-black"
          : "hover:bg-neutral-100 dark:hover:bg-neutral-800",
      ].join(" ")}
    >
      {icon}
      <span className={compact ? "" : "hidden lg:inline"}>{label}</span>
      <span className={compact ? "lg:hidden" : "lg:hidden"}>
        {compact ? label : null}
      </span>
    </button>
  );
}

function hasFiles(e) {
  if (!e?.dataTransfer?.types) return false;
  return Array.from(e.dataTransfer.types).includes("Files");
}

/* ---------- ThemeSwitch (optional) ---------- */
function ThemeSwitch({ mode = "system", setMode, compact = false }) {
  const cycle = () => {
    const order = ["light", "dark", "system"];
    const next = order[(order.indexOf(mode) + 1) % order.length];
    setMode?.(next);
  };

  const icon =
    mode === "dark" ? (
      <Moon className="size-4" />
    ) : mode === "light" ? (
      <Sun className="size-4" />
    ) : (
      <Monitor className="size-4" />
    );

  const label = mode === "dark" ? "Dark" : mode === "light" ? "Light" : "System";

  return (
    <button
      onClick={cycle}
      title={`Theme: ${label} (click to change)`}
      className={[
        "inline-flex items-center gap-2 rounded-xl border text-sm",
        compact ? "px-2.5 py-1.5" : "px-3 py-2",
        "bg-white text-neutral-800 dark:bg-neutral-900 dark:text-neutral-100",
        "border-neutral-200 dark:border-neutral-800",
      ].join(" ")}
    >
      {icon}
      {!compact && <span className="hidden sm:inline">{label}</span>}
    </button>
  );
}
