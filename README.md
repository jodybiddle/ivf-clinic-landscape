# IVF Atlas | Australian clinic landscape

[Open IVF Atlas](https://jodybiddle.github.io/ivf-clinic-landscape/)

Jody and Antony use this independent prototype for market research. It is separate from PrepairIT. UNSW has no role in the prototype.

The market map covers 98 Australian clinics. The target score prioritises clinics for research. The benchmark compares published outcomes against a peer group. Patient mix and treatment methods vary, so clinic ranks cannot predict an individual's outcome.

GitHub Pages is public. The page asks search engines to leave it out of results. Shortlists stay in the browser until shared. Shared links include notes, statuses and score weights. Keep identifying health information out of notes.

## Reports and appearance

Dark mode is the default. The header saves the selected theme in this browser. Download PDF creates a white A4 report locally. The market report follows the current filters and ranking. The benchmark includes a distribution chart for each published measure. Its markers and scale follow the on-screen peer group, sample minimum and any side-by-side comparisons. The shortlist includes statuses and omits personal notes. CSV exports keep their existing columns.

## Data and build

The clinic snapshot came from [YourIVFSuccess](https://yourivfsuccess.com.au/clinics) on 11 December 2026. The site uses ANZARD data from NPESU at UNSW. Check [UNSW's terms](https://yourivfsuccess.com.au/terms) before further use or distribution. Ownership classifications come from public reports and clinic sites.

Run `python3 -I build.py` to regenerate `index.html` from `src/page.html`, `src/pdf.js`, the Atlas icons and `data.json`. The build embeds the MIT-licensed pdf-lib 1.17.1 browser distribution from `vendor/` for offline downloads. Run `node smoke.cjs` with Playwright and Chromium installed to test both themes and the downloads. The snapshot builder uses downloaded source files and `owners.json`.

## Restore IVF Atlas

The tag [ivf-atlas-2026-12-12](https://github.com/jodybiddle/ivf-clinic-landscape/tree/ivf-atlas-2026-12-12) preserves the complete Atlas release, including Patient view, pricing, the ranking changes, assets, build scripts and browser tests. The tag contains site code and data. Personal worksheets and notes remain in each browser.

To republish that release, start in the repository root on a clean, up-to-date main branch. Restore the tagged tree with `git restore --source=ivf-atlas-2026-12-12 --staged --worktree -- .`. Verify the build with `python3 -I build.py` and run `node smoke.cjs` with Playwright and Chromium available. Review and commit the restored tree, then push main. This keeps the full branch history.
