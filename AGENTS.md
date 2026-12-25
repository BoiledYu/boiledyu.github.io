# AGENTS.md — Repository Maintenance & AI Handoff Guide

This repository is the static personal portfolio for **Felix Sun (Zeyu Sun)**, deployed directly via GitHub Pages (`https://boiledyu.github.io/`) from the default branch with **no build step**.

Multiple AI coding agents (e.g. Codex, Antigravity) and the owner's Cloudflare Worker backend (**Studio**, `https://boiledyu-studio.boiledyu.workers.dev/`) may maintain this repository over time. Read this file before making edits.

---

## 1. Required Workflow (Owner Approval Policy)

1. **Inspect recent state first**: Run `git status` and `git log -n 10 --oneline` before editing so you know what Studio or another agent changed recently.
2. **Edit & verify locally first**: Start a local static server (e.g. `py -m http.server 4173 --bind 127.0.0.1`) and verify changes across both **desktop** (`1440px`) and **mobile** (`390px`) viewports in **both English and Chinese (`?lang=zh`)** modes, checking for console errors and horizontal overflow.
3. **Wait for explicit user approval before publishing**: Summarize the modified files and key diffs for the user first. **Do NOT run `git commit` or `git push` until the user explicitly confirms publishing.**
4. **Leave clear handoff trails**:
   - Write descriptive, scoped Git commit messages.
   - If you introduce or change any cross-page convention, invariant, or file structure, update this `AGENTS.md` (and Section 5 Handoff Log) in the same change.

---

## 2. Directory Map & Protected Paths

```text
.
├── index.html          # Main portfolio page (hero + FPGA elevator demo, projects + parking/FinPulse demos, #journal mount)
├── about.html          # Background, education, experience, workflow, interests
├── contact.html        # Contact directory & copy-to-clipboard UI
├── photography.html    # Dark-themed photography gallery (reads `photos.json`, uncropped grid + lightbox)
├── photos.json         # Photography gallery manifest (`src`, optional `en`/`zh`/`exif`, `wide`; Studio-synced)
├── photos/             # Photography gallery images (`photos.json`)
├── journal.json        # Bilingual Engineering Journal entries (Studio-synced)
├── journal.js          # Shared by homepage & Studio preview (`journalView(root, entries, preview)`)
├── journal.css         # Styles for `#journal` (plus mobile header nav spacing on index.html)
├── Felix-Sun.pdf       # Résumé PDF
├── favicon-08.png      # Favicon
├── felix-sun-08.png    # Open Graph preview image
├── felix-f-08.svg      # Monogram emblem
├── project-media/      # Immutable-named project & journal images + `yu-monitor.svg`
└── admin/              # Redirect entry points (`index.html`, `owner.html`) to Studio
```

### Do NOT Break These Invariants
- **Keep root file paths unchanged**: GitHub Pages routes, Open Graph meta tags, and `boiledyu-studio` depend on exact root paths and `project-media/`.
- **`contact.html` Studio markers**: Keep `<!-- contact:start -->` and `<!-- contact:end -->` intact so Studio can update contact rows safely.
- **`index.html` Studio markers**: Keep `#projects > details[data-project="..."]` and `figure[data-media="..."]` intact, and keep `<template id="ym-study">` outside the Studio-generated project rows. Note: hidden `<img>` elements inside collapsed `<details>` or unselected FinPulse screenshot tabs are intentional lazy-loaded assets, not dead placeholders.
- **`journal.js` & `journal.json`**: Keep `journalView(root, entries, preview)` backwards-compatible with Studio preview, and keep `journal.json` valid UTF-8 JSON.
- **Hidden Studio shortcut**: On `index.html`, `about.html`, and `contact.html`, long-pressing `.yu-mark` or `.fish-key` in Chinese mode navigates to `/admin/`. Do not remove this script.

---

## 3. Cross-Page Conventions

- **Header Navigation (`index.html`, `about.html`, `contact.html`)**:
  - Keep all three pages aligned with the same 5 nav controls: `Work`, `Journal`, `About`, `Contact`, and `#lang` (`中文` / `EN`).
  - Keep `.brand` consistent (`#sun` mark in EN, `.yu-mark` fish in ZH, `<span data-z="孙泽宇">Felix Sun</span>`), updating `.brand`'s `aria-label` and `html[lang=zh] .brand { letter-spacing: 0 }` on language toggle.
  - Keep `<= 600px` mobile header spacing compact so all 5 nav items fit on `390px` screens with zero horizontal overflow.
  - `photography.html` intentionally uses a separate dark gallery header (`FELIX SUN.` + `← About` + `#lang`).
- **Bilingual Rules**:
  - Visible text / inner HTML: use `data-z="..."`.
  - Accessible labels: use English default `aria-label="..."` paired with `data-z-aria="..."` (avoid mixed `"English / 中文"` strings). Sync `[data-z-aria]` in the page's language-switch handler.
  - Update `document.title` when switching between EN and ZH.
  - Preserve `?lang=zh` on internal links (including hash links like `index.html?lang=zh#journal`).

---

## 4. Known Early-Stage / Deferred Content

- `journal.json` currently has 1 entry (`01`); filters and search are already implemented and tested for future entries.

---

## 5. Recent Handoff Log

- **2026-12-25 (Antigravity)** — Photography gallery & Studio `photos.json` architecture:
  - Replaced the 3 sample SVG illustrations in `photography.html` with 18 real photographs in `photos/`, backed by `photos.json` (supporting blank titles → index-only, single-language fallback, bilingual titles, optional EXIF exposure line, `wide` feature toggle, uncropped 2-column grid, single-screen portrait lightbox, and Chinese heading `光影集`).
  - Updated `about.html` camera card label (`Photography preview ↗` → `Photography ↗`), and upgraded the private `boiledyu-studio` Worker (`E:\AIWorks\CodexWorks\简历\online-studio`) to upload photos individually via `/photo-upload` and publish `photos.json` atomically with automatic client-side EXIF extraction.
  - Updated `Felix-Sun.pdf` to the revised 1-page LaTeX-style résumé (`e5e5036`).
- **2026-12-25 (Antigravity)** — Consistency & accessibility polish:
  - Unified header nav (`Work`, `Journal`, `About`, `Contact`, `#lang`), bilingual `.brand` (`Felix Sun` ↔ `孙泽宇`), localized `document.title`, and `<= 600px` mobile nav rules across `about.html` and `contact.html` to match `index.html`.
  - Replaced mixed bilingual `aria-label` strings with `data-z-aria` across `index.html` and `about.html`, and localized dialog button `aria-label`s and `document.title` in `photography.html`.
  - Fixed English spacing typo (`tool.I` → `tool. I`) in `journal.json`.
  - Added `.gitignore`, `README.md`, and this `AGENTS.md` handoff guide.
