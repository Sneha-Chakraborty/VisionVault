// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  // Scan your files for class names
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],

  // Enable dark mode via a `.dark` class on <html> (recommended)
  darkMode: "class",

  theme: {
    extend: {
      // Add any custom tokens here if you want later
      // colors: { brand: { DEFAULT: "#111827" } },
      // boxShadow: { card: "0 2px 12px rgba(0,0,0,0.08)" },
    },
  },

  plugins: [],
};
