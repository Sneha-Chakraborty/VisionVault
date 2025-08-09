// src/main.jsx
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

/**
 * Pre-hydration theme init to avoid FOUC:
 * Reads the saved theme ("vv_theme_mode": "light" | "dark" | "system")
 * and applies/removes the `.dark` class on <html> before React mounts.
 */
(function initTheme() {
  try {
    const mode = localStorage.getItem("vv_theme_mode") || "system";
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = mode === "dark" || (mode === "system" && prefersDark);
    document.documentElement.classList.toggle("dark", isDark);
  } catch {
    // If anything fails, just don't crash; App will manage theme later.
  }
})();

const rootEl = document.getElementById("root");
createRoot(rootEl).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
