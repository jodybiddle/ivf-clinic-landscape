# IVF Clinic Landscape

All 98 Australian IVF clinics listed on [YourIVFSuccess](https://yourivfsuccess.com.au/clinics), with owner, size, services and success rates against the national rate. Filter, sort and rank in the browser.

Open the page: https://jodybiddle.github.io/ivf-clinic-landscape/

- `index.html`: the page, with the data built in (works offline too).
- `data.json`: the same data on its own.
- `src/page.html`: the page source; `build.py` embeds `data.json` into it to make `index.html`.
- `build_data.py` and `owners.json`: turn the YourIVFSuccess API responses, plus our ownership checks, into `data.json`.

Data: the public API behind yourivfsuccess.com.au (NPESU, UNSW, from ANZARD), downloaded 11 Dec 2026. Clinic owners for the five big groups come from public reports; "Independent" is not checked clinic by clinic. The target score is our own rough guide, not a quality rating.

Views: **Market map** (filter, sort and rank every clinic), **Benchmark a clinic** (one clinic's scorecard against a peer group, up to three side by side; link straight to it with `#benchmark`) and **Shortlist** (statuses and notes saved in your browser; share them by link).
