# VisionVault

> **Organize photos, create collages, and build free-form vision boards — all in your browser.**  
> VisionVault is a fully client-side, theme-aware React + Tailwind application with drag-and-drop uploads, category tagging, and PNG exports.

---

## 📸 Overview

VisionVault is designed for creatives, planners, and hobbyists who want a **lightweight, offline-capable visual organization tool**.  
You can upload images, tag them, browse in a responsive gallery, then arrange them into **collages** or a **free-form vision board**.  
The app uses **localStorage** for persistence, so your data stays private and offline.

---

## ✨ Features

### Gallery
- Drag-and-drop or file-picker uploads (with image resizing for performance)
- Categorize images with editable tags
- Rename images inline
- View full-size with a Lightbox
- Delete unwanted items
- Dark/light theme support

### Collage Builder
- Choose from multiple layouts: grid, 2×2, 3×3, 1×3, 3×1, mosaic
- Live preview with rearrange
- Clear button to reset layout
- Export final collage as PNG

### Vision Board
- Free-form drag, resize, and rotate items
- Add text directly onto the board with custom color & size
- Add sticky notes
- Auto-arrange or randomize layout
- Scrollable board workspace
- Export with **preserve layout** or **fill grid** options

### Theming
- Dark & light themes with smooth transitions
- Theme toggle stored in localStorage
- Theme-aware colors for all UI elements

---

## 🛠 Tech Stack

**Frontend Framework:**  
- [React 18](https://react.dev/) — functional components + hooks

**Styling & Theming:**  
- [Tailwind CSS](https://tailwindcss.com/) — utility-first styling
- Dark mode with `dark:` variants + CSS variables in `index.css`

**Icons:**  
- [Lucide React](https://lucide.dev/) — lightweight SVG icons

**State & Persistence:**  
- React state hooks
- Browser `localStorage` for offline persistence

**Image Handling:**  
- Custom `fileToDataUrlResized` utility for performance-friendly uploads
- Canvas API for collage/vision board export.

### Privacy
VisionVault is 100% client-side.
No images, tags, or layouts ever leave your browser — everything is stored in localStorage.



## 🚀 Getting Started

### 1. Clone the repo

`git clone https://github.com/Sneha-Chakraborty/VisionVault.git`

`cd visionvault`

`npm install`

`npm run dev`

This starts Vite’s dev server at http://localhost:5173.
