# boiledyu.github.io

Personal portfolio and engineering journal for **Felix Sun (Zeyu Sun)**, hosted on GitHub Pages (`https://boiledyu.github.io/`).

## Directory Structure

```text
.
├── index.html          # Main portfolio page (hero, interactive demos, selected work, journal mount)
├── about.html          # Education, experience, engineering workflow, interests
├── contact.html        # Contact directory & copy-to-clipboard actions
├── photography.html    # Dark-themed photography gallery (reads `photos.json` + lightbox)
├── photos.json         # Photography gallery metadata (titles, EXIF, layout; managed with Studio)
├── photos/             # Photography gallery images
├── journal.json        # Bilingual engineering journal data (managed with Studio)
├── journal.js          # Journal rendering, filtering, search, and lightbox viewer
├── journal.css         # Styles for the Engineering Journal section
├── Felix-Sun.pdf       # Résumé PDF
├── favicon-08.png      # Site favicon
├── felix-sun-08.png    # Open Graph / social preview image
├── felix-f-08.svg      # Monogram emblem
├── project-media/      # Project screenshots, hardware photos, and icons
└── admin/              # Redirect entry points to boiledyu-studio.boiledyu.workers.dev
```

## Maintenance Notes

- **Keep root file paths intact**: GitHub Pages routes, Open Graph tags, and the Cloudflare Worker Studio (`boiledyu-studio.boiledyu.workers.dev`) expect the root HTML/JSON/asset paths and `project-media/` folder to remain at their current locations.
- **Studio-managed regions**: Preserve the `<!-- contact:start -->` / `<!-- contact:end -->` markers in `contact.html` and the `data-project` structure in `index.html` when making manual edits.
