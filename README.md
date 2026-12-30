# GATE 100 — Road to IIT

The original mobile-first GATE CSE 2028 study tracker.

## Run locally
Open this folder in your preferred IDE. From the terminal in this folder:
```sh
python3 -m http.server 8000
```
Open http://localhost:8000 in a browser. No npm packages, build step, or API keys are required.

## Project files
- index.html — entry point
- style.css — mobile-first styling, desktop layout and bottom navigation
- app.js — syllabus data, study planner, topic mastery, timer, review queue, mock tests, notes, mistake records, PYQ tracking, settings and backup
- manifest.webmanifest — app identity and installation
- sw.js — service worker for caching app assets
- icon-192.png, icon-512.png — app icons

## Hosting
Deploy these files to any static HTTPS host. The root directory must contain index.html. The manifest and service worker support home-screen installation on compatible browsers; production installation requires HTTPS.

## Data
Uses browser localStorage, with JSON backup/import support. There is no cloud database or automated account synchronization. A different origin/browser/device will have separate progress unless manually imported. The 2027 syllabus is the provisional baseline for 2028, and the estimated exam date is configurable in Settings.
