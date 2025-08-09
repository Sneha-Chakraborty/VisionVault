import React from "react";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-10 border-t border-neutral-200 dark:border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="text-center sm:text-left text-neutral-700 dark:text-neutral-300">
          <span className="font-medium text-neutral-900 dark:text-neutral-100">VisionVault</span>{" "}
          &middot; {year}
        </div>

        <div className="text-neutral-600 dark:text-neutral-400">
          <span className="hidden sm:inline">Pro tip:&nbsp;</span>
          Drag & drop images anywhere to upload.
        </div>

        <div className="flex items-center gap-3 text-neutral-500 dark:text-neutral-400">
          <a
            href="#"
            className="hover:text-neutral-900 dark:hover:text-neutral-100 transition"
            onClick={(e) => e.preventDefault()}
            title="Privacy Policy (stub)"
          >
            Privacy
          </a>
          <span className="opacity-40">•</span>
          <a
            href="#"
            className="hover:text-neutral-900 dark:hover:text-neutral-100 transition"
            onClick={(e) => e.preventDefault()}
            title="Terms (stub)"
          >
            Terms
          </a>
        </div>
      </div>
    </footer>
  );
}
