# Gevora Study Planner

A standalone, mobile-friendly GATE CS 2028 preparation planner with 57 weekly study plans starting January 4, 2027.

## Run locally
Extract all files into a project folder. Open it with Antigravity or your preferred editor, then run:

    python3 -m http.server 8000

Open http://localhost:8000 in your browser. No npm installation, build step, API key, or backend is required.

## Project files
- index.html: interface
- style.css: responsive design
- app.js: checklist, progress tracking, search, timing, and local persistence
- plan-data.js: editable 57-week roadmap
- study-planner.pdf: downloadable source plan
- favicon.png: favicon

## Hosting
Push the extracted contents to your GitHub repository with index.html in the root. On GitHub Pages, choose Deploy from a branch, main, /(root). For Render choose Static Site, the correct branch, root directory empty, build command echo "No build required", and publish directory ".".

## Data
Progress and the selected study duration are saved via browser localStorage and are specific to the website origin and browser. This standalone planner does not use Supabase or implement account synchronization or PDF import.

The GATE 2027 syllabus is a provisional baseline for 2028; the February 2028 dates should be adjusted once the official schedule is announced.
