# Gevora Study Planner

A standalone, installable Progressive Web App (PWA) for GATE CS 2028 preparation with 57 weekly study plans starting January 4, 2027. Works fully offline after your first visit.

## Run locally
Extract all files into a project folder. Open it with your editor, then run:

    python3 -m http.server 8000

Open `http://localhost:8000` in your browser. No npm installation, build step, API key, or backend is required.

> Service workers require `https://` in production or `http://localhost` / `http://127.0.0.1` for local development.

## Installing as an app
- **Android / Desktop Chrome & Edge:** Tap **Install App** in the header (powered by `beforeinstallprompt`) or choose **Install app** from the browser menu.
- **iPhone / iPad:** Open in Safari, tap **Install App** for guided instructions, or use **Safari → Share → Add to Home Screen**.
- When launched in **standalone mode**, the Install App button hides automatically.

## Offline & PWA features
- **Web App Manifest:** `manifest.webmanifest` with name `Gevora Study Planner`, short name `Gevora`, theme color `#3542D6`, `display: "standalone"`, relative `start_url`/`scope`/`id`, and app shortcuts.
- **Icons:** `192x192` and `512x512` standard icons, `192x192` and `512x512` maskable icons, and `180x180` Apple touch icon inside `icons/`.
- **Service Worker (`sw.js`):** Precaches HTML, CSS, JavaScript, all 57 weeks of study plan data (`plan-data.js`), app icons, `favicon.png`, `manifest.webmanifest`, and `study-planner.pdf` with offline navigation fallback and HTTP Range support for cached PDFs.
- **Mobile-first UX:** Sticky translucent header, safe-area inset support for notched displays, comfortable touch targets, bottom quick-navigation bar on mobile, offline status banner, and zero horizontal scrolling.

## Project files
- `index.html`: interface, PWA meta tags, install instructions modal, and mobile navigation
- `style.css`: responsive mobile-first design with safe-area support
- `app.js`: checklist, progress tracking, search, timing, local persistence, install flow, and service worker registration
- `plan-data.js`: editable 57-week roadmap
- `manifest.webmanifest`: PWA installation manifest
- `sw.js`: versioned offline-first service worker
- `icons/`: generated PNG icons (`any`, `maskable`, and `apple-touch-icon`)
- `study-planner.pdf`: downloadable source plan (cached offline)
- `favicon.png`: browser favicon
- `.nojekyll`: ensures GitHub Pages serves static files directly

## Hosting
All asset paths and the service worker scope (`./`) are relative, so the app works identically on root domains and repository subdirectories.

- **GitHub Pages:** Push the contents to your repository with `index.html` in the root. Go to **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/(root)`. The app works under `https://<user>.github.io/<repo>/`.
- **Render:** Create a **Static Site**, select the branch, leave root directory empty, set build command to `echo "No build required"`, and publish directory to `.`.

## Updating cached assets
When you update `index.html`, `style.css`, `app.js`, `plan-data.js`, or `study-planner.pdf`, bump `CACHE_VERSION` in `sw.js` (e.g. `v1.0.0` → `v1.0.1`). The service worker only cleans up old `gevora-planner-*` Cache Storage entries and **never** erases student `localStorage` data.

## Data persistence
Progress, completed tasks, selected week, and daily study duration are saved via browser `localStorage` under the preserved key `gevora-weekly-planner-v1` (specific to the website origin and browser). App updates preserve existing records.

The GATE 2027 syllabus is a provisional baseline for 2028; the February 2028 dates should be adjusted once the official schedule is announced.
