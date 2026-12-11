# IVF Atlas

[Open the research prototype](https://jodybiddle.github.io/ivf-clinic-landscape/)

Jody and Antony use IVF Atlas to study the Australian IVF market and explore how a patient might compare clinics. This project is independent of PrepairIT. A future discussion with UNSW is a possibility. UNSW has no role in this prototype.

## Access

The GitHub Pages site and repository are public. All views share a noindex directive. Use fictional scenarios and keep personal health information out of notes, exports and links.

The shortlist, worksheets, market filters and benchmark settings live in the browser. Sharing creates a snapshot of the shortlist in the URL fragment. Anyone with that link can read its contents. Notes are optional and worksheets stay local. Shortlist CSV exports include notes and research fields. The patient search resets on reload.

## Working with the data

- [Market](https://jodybiddle.github.io/ivf-clinic-landscape/#market) counts clinic locations. Select a region or owner to filter the directory. The matrix shows both together. Directory filters narrow the rows and CSV.
- [Benchmark](https://jodybiddle.github.io/ivf-clinic-landscape/#benchmark) ranks one measure and age band at a time. The sample threshold applies to every clinic, including selected sites. The source supplies a total sample per measure across ages. Rank is one plus the number of eligible clinics with higher rates. Ties share a rank. A group needs two eligible sites to show ranks. The histogram filters rows and keeps the original ranks. Export includes the full group and selected sites.
- [Patient view](https://jodybiddle.github.io/ivf-clinic-landscape/#patient) ranks clinics by births per treatment attempt in the selected age group. IVF history adds a separate result for first-ever or complete retrieval cycles without changing rank. The Outcome menu lets you explicitly rank by either retrieval measure. These use the broader 35–42 age band for patients aged 35 and over. Complete cycles include first-time and returning patients. A missing measure stays unavailable and never counts as zero. It uses listed services, straight-line distance and published fee estimates. A saved, complete quote for the selected treatment takes priority. Postcode centres are estimates. Unknown costs remain visible for confirmation. Outcome figures describe groups. Patient mix and treatment choices can differ.
- [Shortlist](https://jodybiddle.github.io/ivf-clinic-landscape/#shortlist) holds notes and follow-up status. A clinic has one worksheet at a time. Record the same treatment and fee assumptions when comparing quotes.

## Pricing

The fee snapshot in [fees.json](fees.json) covers 86 of the 98 sites. Each record identifies the clinics, the source URL and any assumptions. We checked the links and schedules on 12 December 2026. Prices are estimates in Australian dollars. A shared schedule may apply to multiple clinics. Confirm the price at the specific site. The other 12 sites need an individual quote.

The budget filter uses the low end of a range. It keeps unknowns and overlapping ranges visible. We show schedules dated 2025 for context and exclude them from price sorting and budget calculations. The two calculated estimates combine line items from the linked fee schedules. The Connect IVF calculation includes $700 lab processing, $1,250 egg collection, $300 anaesthesia, $900 transfer and $150 estimated medication. Coastal IVF adds a $750 establishment fee to the management fee after rebates. Published inclusions vary.

## Sources

The 98-site snapshot comes from [YourIVFSuccess](https://yourivfsuccess.com.au/clinics), run by NPESU at UNSW using ANZARD data. The download date was 11 December 2026. Treatment years vary by measure. Verify permissions under [UNSW’s terms](https://yourivfsuccess.com.au/terms) before further use or distribution. Owner classifications use public reports and clinic websites. They can change. Fee categories do not establish actual prices.

The map uses simplified [Natural Earth state boundaries](https://www.naturalearthdata.com/) at 1:50m. Postcode coordinates are median latitude and longitude by postcode from the [GeoNames Australia postal file](https://download.geonames.org/export/zip/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The assets directory contains the licences for Lucide icons, Plus Jakarta Sans and Public Sans.

## Build and check

Run `python3 -I build.py` to combine the page template, styles, scripts, assets and data into `index.html`. Open that file directly for offline use. The touch icon is a separate PNG. No application server is required.

Run `node smoke.cjs` with Playwright and Chromium available for the browser checks. The test uses a fresh browser context and local HTML. It checks filters, sample rules, comparison, patient search, notes, shared links, CSV and mobile layouts.

`build_data.py` builds the snapshot from previously downloaded source files and the manual checks in `owners.json`. Recheck dates, services and ownership before replacing the snapshot.
