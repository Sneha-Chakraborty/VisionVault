// src/App.jsx
import React, { useEffect, useMemo, useState } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";

import Uploader from "./components/Uploader/Uploader";
import CategoryGrid from "./components/Gallery/CategoryGrid";
import CarouselRow from "./components/Gallery/CarouselRow";
import Lightbox from "./components/Gallery/Lightbox";

import CollageBuilder from "./features/CollageBuilder";
import VisionBoard from "./features/VisionBoard/VisionBoard";

import useLocalStorage from "./lib/useLocalStorage";
import { fileToDataUrlResized } from "./lib/utils";

// Default categories for new installs
const DEFAULT_CATEGORIES = ["Uncategorized", "Family", "Travel", "Work", "Inspiration"];

// --- Theme helpers (JS only) ---
function applyTheme(mode) {
  const html = document.documentElement;
  if (mode === "system") {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    html.classList.toggle("dark", prefersDark);
  } else {
    html.classList.toggle("dark", mode === "dark");
  }
}

export default function App() {
  // Tabs + search
  const [activeTab, setActiveTab] = useState("gallery"); // "gallery" | "collage" | "board"
  const [query, setQuery] = useState("");

  // Theme mode (persisted)
  const [themeMode, setThemeMode] = useLocalStorage("vv_theme_mode", "system");

  // Data: images + categories (persisted)
  const [images, setImages] = useLocalStorage("vv_images_v1", []);
  const [categories, setCategories] = useLocalStorage("vv_categories_v1", DEFAULT_CATEGORIES);

  // Gallery UI state
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [viewer, setViewer] = useState(null); // { cat: string, index: number } | null

  // --- Theme wiring ---
  useEffect(() => {
    applyTheme(themeMode);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => {
      if (themeMode === "system") applyTheme("system");
    };
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, [themeMode]);

  // Category helpers
  const addCategory = (label) => {
    const clean = (label || "").trim();
    if (!clean) return;
    setCategories((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
  };

  // Image helpers
  const addImages = (items, targetCats) => {
    const catset = new Set(targetCats?.length ? targetCats : ["Uncategorized"]);
    setImages((prev) => [
      ...items.map((it) => ({
        id: crypto.randomUUID?.() || Math.random().toString(36).slice(2),
        name: it.name || "photo",
        src: it.src,
        categories: Array.from(catset),
        createdAt: Date.now(),
      })),
      ...prev,
    ]);
  };

  const removeImage = (id) => setImages((prev) => prev.filter((im) => im.id !== id));

  const updateImageCats = (id, cats) =>
    setImages((prev) => prev.map((im) => (im.id === id ? { ...im, categories: cats } : im)));

  // Drag/drop from Header’s global uploader
  const handleHeaderFilesSelected = async (files) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    const items = [];
    for (const f of list) {
      const src = await fileToDataUrlResized(f);
      items.push({ name: f.name, src });
    }
    addImages(items, ["Uncategorized"]);
  };

  // Search + category mapping
  const filteredByQuery = useMemo(
    () => images.filter((i) => i.name.toLowerCase().includes(query.toLowerCase())),
    [images, query]
  );

  const imagesByCategory = useMemo(() => {
    const map = new Map();
    map.set("All", filteredByQuery);
    for (const c of categories) {
      map.set(c, filteredByQuery.filter((i) => i.categories.includes(c)));
    }
    return map;
  }, [filteredByQuery, categories]);

  // Renderers
  const renderGallery = () => (
    <section className="mt-6">
      <Uploader addImages={addImages} categories={categories} addCategory={addCategory} />

      {/* Category chips */}
      <div className="mt-8 flex flex-wrap gap-2">
        {["All", ...categories].map((c) => (
          <button
            key={c}
            onClick={() => setSelectedCategory(c)}
            className={[
              "px-3 py-1.5 rounded-full text-sm border",
              selectedCategory === c
                ? "bg-black text-white border-black dark:bg-white dark:text-black dark:border-white"
                : "bg-white hover:bg-neutral-50 border-neutral-300 dark:bg-neutral-900 dark:hover:bg-neutral-800 dark:border-neutral-700",
            ].join(" ")}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Selected Category grid */}
      <CategoryGrid
        title={`${selectedCategory} — ${imagesByCategory.get(selectedCategory)?.length || 0} photos`}
        images={imagesByCategory.get(selectedCategory) || []}
        onOpen={(index) => setViewer({ cat: selectedCategory, index })}
        removeImage={removeImage}
        updateImageCats={updateImageCats}
        allCategories={categories}
      />

      {/* Carousels for each category */}
      <div className="mt-12 space-y-12">
        {categories.map((c) => (
          <div key={c}>
            <CarouselRow
              title={c}
              images={imagesByCategory.get(c) || []}
              onOpen={(index) => setViewer({ cat: c, index })}
              removeImage={removeImage}
              updateImageCats={updateImageCats}
              allCategories={categories}
            />
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {viewer && (
        <Lightbox
          images={imagesByCategory.get(viewer.cat) || []}
          startIndex={viewer.index}
          onClose={() => setViewer(null)}
        />
      )}
    </section>
  );

  const renderCollage = () => (
    <CollageBuilder categories={["All", ...categories]} imagesByCategory={imagesByCategory} />
  );

  const renderBoard = () => (
    <VisionBoard categories={["All", ...categories]} imagesByCategory={imagesByCategory} />
  );

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        query={query}
        setQuery={setQuery}
        onFilesSelected={handleHeaderFilesSelected}
        // To show the theme toggle inside Header, pass these:
        // themeMode={themeMode}
        // setThemeMode={setThemeMode}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        {activeTab === "gallery" && renderGallery()}
        {activeTab === "collage" && renderCollage()}
        {activeTab === "board" && renderBoard()}
      </main>

      <Footer />

      {/* Floating Theme Toggle (remove if you put the toggle into Header) */}
      <ThemeToggle mode={themeMode} setMode={setThemeMode} />
    </div>
  );
}

/* ========== Tiny Floating Theme Toggle ========== */
function ThemeToggle({ mode, setMode }) {
  const cycle = () => {
    const order = ["light", "dark", "system"];
    const next = order[(order.indexOf(mode) + 1) % order.length];
    setMode(next);
  };

  const label = mode === "system" ? "System" : mode === "dark" ? "Dark" : "Light";

  return (
    <button
      onClick={cycle}
      title={`Theme: ${label} (click to change)`}
      className="fixed bottom-4 right-4 z-50 rounded-full border bg-white text-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:border-neutral-700 border-neutral-200 shadow px-3 py-2 text-xs"
    >
      Theme: {label}
    </button>
  );
}
