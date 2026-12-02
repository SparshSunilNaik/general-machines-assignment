# C: Site data for the Sukhumvit (Asok to Phrom Phong) 3D plot tool

Research date: 2 Dec 2026. Study bbox: lat 13.728–13.742, lon 100.555–100.575 (about 2.15 km x 1.55 km). It runs from Sukhumvit Soi 8–12 and Nana/Asok in the west, through Soi 21 (Asok Montri) to 39, to Phrom Phong/EmQuartier in the east, and includes the even-numbered sois south of the road.

Tags: **[MEASURED]** = I fetched and counted it in this session. **[DOCUMENTED]** = stated by the provider's docs, terms or metadata, URL given. **[UNVERIFIED]** = from search snippets, listings, memory or inference; check before relying on it.

All raw files are in `scratchpad/research/` (`data/`, `tiles/`, `imagery/`, `scripts/`):
- `data/osm_map.xml`: OSM extract
- `data/osm_analysis.txt`, `data/road_tags.txt`, `data/candidates.txt`: analysis output
- `data/overture_buildings_bbox.csv`
- `tiles/ofm_14_*.pbf`: four OpenFreeMap z14 tiles
- `imagery/esri_<wayid>.jpg`: imagery with the OSM outline drawn on top
- `scripts/`: `analyze_osm.py`, `mvt.py` (a minimal MVT decoder), `candidates.py`, `overture.py`, `imagery_check.py`

---

## 0. TL;DR recommendation

| Need | Recommended source | Key-free? | Licence / attribution |
|---|---|---|---|
| Basemap and road and building context in MapLibre | **OpenFreeMap** vector tiles (`https://tiles.openfreemap.org/styles/liberty` or `/planet`) | Yes | ODbL data + OpenMapTiles schema. Attribution: "OpenFreeMap © OpenMapTiles Data from OpenStreetMap" (it is in the TileJSON) |
| Per-building 3D context with real heights (Three.js) | **A GeoJSON of the corridor baked at build time** from OSM (Geofabrik extract or a one-off Overpass/API pull), plus the **Overture buildings** footprints that fill gaps | Yes (static file on Vercel) | ODbL. Credit "© OpenStreetMap contributors". Overture also needs its source credits (Google Open Buildings CC-BY/ODbL, Microsoft ML Buildings ODbL). Share-alike applies to any *derived database* you publish |
| Road geometry and lanes | OSM `highway=*` with `lanes` (baked as above). Width = lanes × ~3.25 m (a heuristic) | Yes | ODbL |
| Satellite underlay | **Esri World Imagery**: 0.5 m Vantor WV02, captured 2026-03-05 over Bangkok | No key needed for the tile URL, but the terms require an ArcGIS account/Location Platform; free tier 2M tiles/month | "Esri, Vantor, Earthstar Geographics, and the GIS User Community" + "Powered by Esri" |
| Zoning (BMA comprehensive plan) | **No machine-readable layer found.** Hand-digitise the few zones you need from the official PDFs/maps, or hard-code them | n/a | Gov't material; cite BMA Dept. of City Planning and Urban Development |
| Cadastre (parcels) | **None usable.** DOL LandsMaps requires ThaiD for parcel identifiers, has no open licence, and blocked access from outside Thailand. Have the user draw the plot | n/a | Do not scrape |

Do not call Overpass from the browser at runtime. It was **completely unavailable** during this session (section 3).

---

## 1. OpenStreetMap coverage in the bbox

### 1.1 How it was measured
- Overpass API: `overpass-api.de` returned **HTTP 502 "server is currently at capacity… request queue is full"** on four attempts. `overpass.private.coffee` returned **HTTP 504** or timed out after 120 s on four attempts. `maps.mail.ru` returned 504 and `overpass.kumi.systems` did not connect. [MEASURED]
- Fallback: one call to the OSM editing API, `https://api.openstreetmap.org/api/0.6/map?bbox=100.555,13.728,100.575,13.742`. It returned 200 and 741 kB: 23,764 nodes, 4,560 ways and 246 relations. [MEASURED] (A single research call is acceptable. The OSM API usage policy forbids using it as a data backend for an app: https://operations.osmfoundation.org/policies/api/ [DOCUMENTED].)
- An element was counted if its node centroid fell inside the bbox. The API returns whole ways that touch the bbox, so a few edge ways are partial; the effect is negligible.

### 1.2 Buildings [MEASURED]
| Metric | Value |
|---|---|
| Ways with `building=*` (centroid in bbox) | **2,479** |
| …with `height` | 65 (**2.6%**) |
| …with `building:levels` | 449 (**18.1%**) |
| …with either | 451 (**18.2%**) |
| Total footprint area | 1,030,420 m² |
| Footprint area covered by height/levels | 348,009 m² (**33.8%**) |
| Buildings with footprint >1,000 m² | 225, of which 115 (**51.1%**) have height/levels |
| `building:part` ways | 62, all with height/levels |
| Building relations | 2 |
| `building=` values | yes 1,960; house 185; commercial 117; apartments 99; hotel 28; carport 23; … |
| Most common `building:levels` values | 4 (136), 2 (57), 8 (42), 5 (24), 3 (19), 6 (16) … 30, 32, 40, 50 |

Interpretation:
- Large towers are reasonably covered by `building:levels`. Examples: Ashton Asoke 50, Asok Place 40 and 120 m, CTI Tower 40, Celes Asoke 40, Marriott Marquis 37, Terminal 21 32 and 50 m, 39 by Sansiri 32, S31 Sukhumvit 28 and 106 m.
- Most low-rise shophouses and houses have no height. Explicit `height` is rare (2.6%). Some values carry units ("45 m"), so the parser must handle them.
- Practical rule: height = `height`, else `building:levels` × 3.2–3.5 m, else a low-rise default of about 7–10 m. The OpenMapTiles default of 5 m is too low for Bangkok shophouses, which are typically 3–4 storeys. [UNVERIFIED heuristic]

### 1.3 Roads [MEASURED]
| Metric | Value |
|---|---|
| Ways with `highway=*` | **1,207** (service 607, footway 276, residential 198, primary 48, steps 31, primary_link 13, cycleway 12, tertiary 8 …) |
| …with `width` | 3 (**0.2%**) |
| …with `lanes` | 88 (**7.3%**) |
| …with either | 91 (**7.5%**) |
| Vehicular ways only (874) | width 1 (0.1%), lanes 88 (10.1%), either 89 (**10.2%**) |
| Vehicular length | 69.5 km, of which 17.6 km (**25.4%**) has lanes/width |
| By class | primary 48/48 (100%) have lanes; tertiary 5/8; residential 29/198 (15%); service 2/607 (0%) |
| Other tags | oneway 205, surface 144, maxspeed 72, sidewalk 18 |

So main roads have lane counts but sois mostly do not. `width` is effectively absent.

---

## 2. Vector tiles, 3D buildings, imagery

### 2.1 OpenFreeMap (recommended basemap) [MEASURED unless noted]
- TileJSON `https://tiles.openfreemap.org/planet` points to `https://tiles.openfreemap.org/planet/20261122_124456_pt/{z}/{x}/{y}.pbf` (OSM data from 22 Nov 2026). It uses the OpenMapTiles schema v3.16.0, maxzoom 14, and serves `access-control-allow-origin: *`, `cache-control: public, max-age=3600` through Cloudflare. No key.
- Building layer fields: `render_height`, `render_min_height`, `hide_3d`, `colour`, at z13–14. The Liberty style already ships a `building-3d` `fill-extrusion` layer from z14 that uses `render_height`/`render_min_height` and filters out `hide_3d`.
- I decoded the four z14 tiles over the bbox (x 12768–12769, y 7560–7561):
  - The building layer has only **297 features**, but they contain **19,863 polygon rings**. Buildings are **merged into multipolygons grouped by height**, with no OSM id, name or levels.
  - **85.5% of rings have `render_height = 5`**, which is the default for an unknown height. Next most common: 11 m (2.8%), 15 m (2.5%), 8 m (1.9%). Per-feature max is 236 m.
- The transportation layer has `class`, `subclass`, `oneway`, `brunnel`, `layer`, `surface` and similar, but **no `lanes` or `width`**. Classes present: service 638, primary 393, path 201, motorway 181 (the expressway), secondary 167, minor 97, tertiary 95, rail 19.
- Verdict:
  - Good as a free, keyless, attractive context layer in MapLibre: grey extrusions plus roads.
  - Not good for per-building interaction (no ids, merged features), accurate heights (85% default to 5 m), or road widths.
  - For the Three.js scene near the plot, use the baked per-building GeoJSON.
- Terms (https://openfreemap.org/tos/, last updated 24 Nov 2026) [DOCUMENTED]:
  - Free and "as-is", with no limits on views or requests (homepage).
  - Prohibits "collect[ing] data from the service in automated ways" except user-initiated offline downloads (≤3,000 tiles / ≤50 MB, ≤4 parallel requests, unique User-Agent).
  - Hungarian law; may be discontinued without notice.
  - Attribution string (TileJSON): `OpenFreeMap © OpenMapTiles Data from OpenStreetMap`.
  - Commercial use is not explicitly addressed. The homepage says there are no restrictions on use. [UNVERIFIED for commercial use]
  - Risk: single provider with no SLA. Mitigation: OpenFreeMap is self-hostable (open source), or use Protomaps PMTiles on Vercel/R2.

### 2.2 Protomaps [DOCUMENTED]
- Buildings layer has `height`, `min_height`, `layer` and `kind` ("May be quantized at low zoom levels"): https://docs.protomaps.com/basemaps/layers
- Hosted API: **requires an API key**; free for non-commercial use; commercial use via GitHub Sponsors (https://protomaps.com/api).
- Alternatively, **self-host a PMTiles extract** cut from the daily build. A small Bangkok extract is a static file, can be served from Vercel/R2/S3 and needs no key. Data is OSM, so building-height coverage is the same as OSM: about 18% per building, about 34% by footprint area. [UNVERIFIED that the Protomaps derivation matches exactly; same OSM source]
- Attribution: © OpenStreetMap; Protomaps credit requested.

### 2.3 MapTiler [DOCUMENTED]
- Needs an API key.
- Free plan: 5k sessions/month, 100k API requests, MapTiler logo on the map. Described as "suitable for testing, PoC, prototyping, personal, or non-commercial use" (https://www.maptiler.com/cloud/pricing/).
- Building heights come from the same OSM data. No advantage for Bangkok heights.

### 2.4 Overture Maps buildings [MEASURED]
- Release **2026-11-18.0** (latest per https://stac.overturemaps.org/catalog.json), queried with DuckDB on `s3://overturemaps-us-west-2/release/2026-11-18.0/theme=buildings/type=building/*` for buildings fully inside the bbox.
- **4,218 buildings**. **60 have `height`, 437 have `num_floors`, 438 have either (10.4%).**
- By source:
  - OpenStreetMap: 2,436 (all 60 heights and all 437 floor counts)
  - Google Open Buildings: 1,477 (0 heights)
  - Microsoft ML Buildings: 305 (0 heights)
- Conclusion: Overture adds about 1,780 footprints, mostly ML-detected small and low-rise buildings that OSM lacks. It adds **no new height information in Bangkok**; all heights come from OSM.
- Use it to fill footprint gaps in the baked GeoJSON, with a default low-rise height.
- Licence: buildings theme ODbL; Google Open Buildings CC-BY-4.0/ODbL. [DOCUMENTED: https://docs.overturemaps.org/attribution/ (not fetched; licence per theme stated in Overture docs) — UNVERIFIED wording]

### 2.5 Other height sources [UNVERIFIED / DOCUMENTED]
- **Google Open Buildings 2.5D Temporal**: a 4 m raster of building height for 2016–2023, covering South-East Asia (Thailand inclusion not confirmed). Height band **0–100 m**, which would clip Asok towers. CC-BY-4.0/ODbL (https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_Research_open-buildings-temporal_v1). Could fill low-rise heights only.
- Google Photorealistic 3D Tiles (Map Tiles API) would give real 3D massing but needs a key, billing and Google attribution, and has strict terms. Not key-free.

### 2.6 Satellite imagery
- **Esri World Imagery**
  - Tile endpoint `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}` returned 200 with `Access-Control-Allow-Origin: *` and no key. [MEASURED]
  - Identify query at Asok gave source "Vivid Advanced", WV02, **0.5 m resolution, captured 2026-03-05**, stated accuracy **8.47 m**, block `DYNAMIC_ESRI_Bangkok_26Q1`, release "Raster Basemaps 2026.R06". [MEASURED]
  - Expect up to ~8 m offset and tall-building lean relative to OSM vectors. In my overlays the OSM outlines line up well at ground level, but tower roofs lean.
  - Terms: item licence is the "Esri Master License Agreement". The layer is "not intended to be used to export tiles for offline" use. Access information/attribution: "Esri, Vantor, Earthstar Geographics, and the GIS User Community" (https://www.arcgis.com/sharing/rest/content/items/10df2279f9684e4a9f6a7f08febac2a9?f=json). [DOCUMENTED]
  - Esri developer guidance requires "Powered by Esri" + data attribution in all apps that use Esri content (https://developers.arcgis.com/maplibre-gl-js/terms-of-use/). [DOCUMENTED]
  - The sanctioned route for MapLibre is an ArcGIS Location Platform account + API key. Free tier is **2M basemap tiles/month**, then $0.15 per 1,000 (https://www.esri.com/en-us/arcgis/products/arcgis-location-platform/services/basemaps-mapping). [DOCUMENTED]
  - The keyless legacy URL works technically. Older community guidance allowed non-Esri clients only for non-revenue use with an ArcGIS account (https://community.esri.com/t5/arcgis-online-questions/current-terms-of-use-for-http-services/m-p/173432). [UNVERIFIED as current]
  - Recommendation: for a demo it is fine with attribution. For production, get a free Location Platform key, restricted by referrer.
- Alternatives:
  - EOX Sentinel-2 cloudless (10 m, too coarse for drawing plots).
  - Mapbox/MapTiler satellite (keys).
  - Bing (key).
  - There is no truly key-free, high-resolution, clearly licensed imagery for Bangkok.

---

## 3. Overpass API policy, CORS, alternatives

- Policy (https://dev.overpass-api.de/overpass-doc/en/preface/commons.html) [DOCUMENTED]:
  - Guideline of about 10,000 requests/day and about 1 GB/day per user. Users are identified by IP.
  - Slot-based rate limiting returns HTTP 429; resource refusals return 504.
  - "Apps that serve more than OSM mappers should not rely on the public instances as their backend". Self-host for that.
  - The 502 body I received says: "This public endpoint is intended for browser-based and human-operated tools. For automated or high-volume use, run a local Overpass API instance". [MEASURED]
- Availability in this session [MEASURED]:
  - overpass-api.de returned 502 "at capacity" on 4 of 4 attempts over about 10 minutes.
  - private.coffee returned 504 or timed out on 4 of 4.
  - mail.ru returned 504; kumi.systems did not connect.
  - Status endpoints timed out after 20 s.
- CORS: overpass-api.de responses (even its 502) carry `access-control-allow-origin: *` [MEASURED]. A POST with `application/x-www-form-urlencoded` is a CORS "simple request" with no preflight. So browser calls technically work when the server is up. The OPTIONS probe timed out, so preflight is untested.
- Alternatives:
  - **Best: bake the data at build time.** Extract the corridor once from Geofabrik `asia/thailand-latest.osm.pbf` (osmium/ogr2ogr) or from Overture GeoParquet (DuckDB, as done here), and commit a static GeoJSON (or PMTiles) to the Vercel deployment. That means zero runtime dependency and deterministic demos.
  - Optional runtime refresh: rotate endpoints (overpass-api.de, overpass.private.coffee, maps.mail.ru/osm/tools/overpass) with exponential backoff and a cached fallback.
  - Keep the OSM editing API out of the app (policy).

---

## 4. Official Bangkok GIS: zoning and cadastre

### 4.1 Comprehensive plan (ผังเมืองรวมกรุงเทพมหานคร)
- **In force:** Bangkok Comprehensive Plan B.E. 2556 (2013), the 3rd revision, extended. The **4th revision** draft was approved by the Bangkok Provincial Town Planning Committee on 9 Apr 2026, with promulgation expected around **mid-2027**. About 90% of zones are reportedly unchanged; more high-density zoning around rail. [DOCUMENTED in news: https://www.nationthailand.com/news/general/40062056, https://www.nationthailand.com/thailand/bangkok/40071451; search snippets — UNVERIFIED details]
- Probes from this (non-Thai) network [MEASURED]:
  - `cpd.bangkok.go.th`, `bmagis.bangkok.go.th` and `data.bangkok.go.th`: TLS connection reset.
  - `plan.bangkok.go.th`, `cpudgiscenter.bangkok.go.th`, `gis.dpt.go.th`, `plan.dpt.go.th`: DNS does not resolve.
  - `www.dpt.go.th`: HTTP/2 cancel.
  - `webportal.bangkok.go.th/cpd`: 403.
  - `data.go.th`: 403.
  - `landsmaps.dol.go.th`: timeout.
  - Most Thai government GIS hosts appear **geo-blocked or unreachable from outside Thailand**. A browser app hosted on Vercel, with users in Thailand, may still reach them, but you cannot rely on them server-side.
- **plan4bangkok.com** (the 4th-revision consultation site run for the BMA Dept. of City Planning and Urban Development) is reachable. Its `/download/` page links only to **Google Drive folders/PDFs**: public-hearing documents, the "15-day posting" plan documents, and the progress report. **No shapefile, WMS or ArcGIS service was found.** [MEASURED]
- data.go.th lists **"BDCTL_POLYGON"**, a Bangkok building-control ordinance polygon from the Bureau of City Planning and Urban Development, created 2022. It is related to building-control areas, not the comprehensive-plan land-use colours. The format and licence could not be confirmed (403). [UNVERIFIED] URL: https://data.go.th/en/dataset/bdctl_polygon (mirror https://dev.data.go.th/en/dataset/bdctl_polygon).
- LandsMaps (DOL) has a zoning lookup ("ตรวจสอบการใช้ประโยชน์ที่ดินตามผังเมือง") for viewing only. [UNVERIFIED]
- **Recommendation:** for the demo corridor, hand-digitise the handful of zone polygons (most of the Asok–Phrom Phong frontage is commercial พ. or high-density residential ย. in the 2556 plan) from the official map PDF. Store each with a citation and a "2556 plan, verify for 4th revision" flag. The specific zone codes for the corridor are [UNVERIFIED]; read them from the official map.

### 4.2 Cadastre (DOL LandsMaps)
- No open cadastral licence. Since 1 Jun 2023 LandsMaps shows deed number, survey page and parcel number only to users verified through ThaiD (anti-fraud) (https://www.prachachat.net/property/news-1311312). [DOCUMENTED in news]
- Host unreachable from here. Scraping would be inappropriate, both legally and under the terms.
- The only open DOL WMS found is for **public land (น.ส.ล.)**, CC-BY (https://data.go.th/en/dataset/nsl-dol; service at bpt.dol.go.th/landspublic). [UNVERIFIED wording] It does not cover private parcels.
- **Recommendation:** the user draws the plot. Optionally snap to OSM building/landuse edges. Show a disclaimer that it is not a survey boundary.

---

## 5. Road widths

- **No official right-of-way (ROW) dataset found online** for Sukhumvit Road, Asok Montri or Soi 39. Search found nothing citable; BMA/DPT hosts were unreachable. [MEASURED and UNVERIFIED for any figure]
- What OSM says [MEASURED, from `data/road_tags.txt`]:
  - **Sukhumvit Road** (`highway=primary`): mapped as **two one-way carriageways**, typically `lanes=3` each, 4–5 at junction approaches (e.g. way/25047595 `lanes=5`, `turn:lanes=through|through|through|right|right`). No `width` tag. The BTS viaduct runs above.
  - **Asok Montri Road (Soi 21)** (`primary`): two one-way carriageways, `lanes` 2–4, up to 6 at the Sukhumvit junction approach (way/272531304, 453635649). maxspeed 60. No `width`.
  - **Soi Sukhumvit 39** (`tertiary`): `lanes=2`, maxspeed 30. One segment is `oneway=yes`, concrete (way/342245569). No `width`.
  - Soi 23, 27, 31, 33, 35 (`residential`; 31 is partly `tertiary`): maxspeed 30, **no lanes or width**. Soi 33 has `sidewalk=both`.
  - Soi 22 is `unclassified` with `sidewalk=both`. Soi 24 is `tertiary`, concrete.
- Derived estimate [MEASURED geometry, UNVERIFIED interpretation]:
  - Median centreline separation between the two Sukhumvit carriageways is **12.7 m** (p10 11.1, p90 15.1).
  - With 3 lanes × ~3.25 m per side, that implies a kerb-to-kerb width of about 22–23 m. Adding footpaths gives a ROW of roughly 28–32 m.
  - Asok Montri median separation is 8.9 m (highly variable, 6.7–19.8 m).
  - Treat all of these as visual approximations only.
- Regulatory relevance [UNVERIFIED]:
  - Thai Ministerial Regulation No. 33 (B.E. 2535) defines high-rise as ≥23 m. It requires land for high-rise or extra-large buildings to abut a public road of a minimum width; commonly cited as ≥10 m, and ≥18 m for ≥30,000 m².
  - The BMA comprehensive plan conditions some uses and FAR on road width.
  - The Ashton Asoke case (Supreme Administrative Court, 27 Jul 2023: permit unlawful because its access was over MRTA land; a Council of State opinion was reported in Oct 2026) is the local example of frontage-width rules (https://www.nationthailand.com/business/corporate/40072754).
  - If the tool shows road width, the UI should label it "approximate (OSM lanes × 3.25 m)".

---

## 6. Candidate demonstration plots

I checked each against Esri imagery from 2026-03-05, with the OSM outline drawn in magenta (`imagery/esri_<wayid>.jpg`). All ownership and sale status is **[UNVERIFIED]**.

### A. Corner plot "TENTH Avenue", Sukhumvit Road x Soi 10 (main-road frontage, irregular)
- OSM way/62229189: `landuse=construction`, `barrier=wall`, `name=TENTH Avenue`, last edited 2026-07-07. [MEASURED]
- Centroid **13.73851, 100.55689**. Area about **9,566 m²** (~6 rai). Perimeter 447 m. 17 vertices. Irregular, about 114 × 161 m, with a notch on the west side. [MEASURED]
- Frontage:
  - About **66 m directly on Sukhumvit Road**, south side, under the BTS viaduct, between BTS Nana and Asok.
  - About 75 m along **Soi Sukhumvit 10** (4 m from the plot edge), so it is a corner plot.
  - Soi Prida/service lanes on the other edges. [MEASURED]
- Imagery (Mar 2026): **cleared, vacant ground**, walled. [MEASURED visually]
- Neighbours: 12-, 17- and 25-storey towers within 130 m on the main road, low-rise shophouses and houses behind.
- News/listing: a JLL listing describes "4.5 rai (7,373.6 m²)" of freehold land "on Sukhumvit road (Sukhumvit 10)", 280 m from BTS Nana. A 2024 construction blog lists a "10th Avenue" project at "Corner Sukhumvit Road Soi 10" (https://futuresoutheastasia.com/bangkok-construction-update-2024/). [UNVERIFIED; the area differs from OSM]
- Why it is a good demo: a big irregular corner lot with main-road frontage, an elevated BTS line in front, and a mix of towers and shophouses around it. It shows setbacks to two roads.
- Caveats:
  - It is west of Asok (Soi 10). It is inside the bbox but not in the Soi 21–39 stretch.
  - It may go under construction at any time.

### B. Vacant inner lot, Soi Sukhumvit 22 (beside Holiday Inn and EmSphere)
- OSM way/1306270757: `landuse=meadow`, v1, 2024-08-08. [MEASURED]
- Centroid **13.73252, 100.56539**. Area about **3,350 m²** (~2.1 rai). Nearly square, about 59 × 63 m, 4 vertices. [MEASURED]
- Frontage:
  - West side on **Soi Sukhumvit 22** (6 m from the plot edge; tagged `sidewalk=both`).
  - Set back about 80 m south of the Sukhumvit centreline, behind the 8-storey Holiday Inn Bangkok Sukhumvit, which fronts the main road. [MEASURED]
- Imagery (Mar 2026): **overgrown vacant land with trees**. The large EmSphere mall (solar roof) is immediately east. A tower is to the south. [MEASURED visually]
- Neighbours (OSM): Holiday Inn (8 fl), EMSPHERE (5 fl podium, opened Dec 2023), RSU Tower (18 fl / 68 m), S31 Sukhumvit (28 fl / 106 m) across the road, Marriott Marquis Queen's Park (37 fl) about 250 m south.
- Why it is a good demo:
  - A clean, simple shape for a first demo.
  - Dramatic neighbours (a mall box and towers) for shadow and massing comparison.
  - An inner-soi frontage, where soi width limits what can be built.
- Caveats: it may be part of an adjoining owner's land (hotel/EmSphere); not confirmed. [UNVERIFIED]

### C. Surface car park, inner block between Soi 27 and Soi 31 (north side, landlocked-looking)
- OSM way/769801856: `amenity=parking`, `parking=surface`, `access=private`, edited 2025-09-01. [MEASURED]
- Centroid **13.73809, 100.56539**. About **2,200 m²**. Long, thin trapezoid about 43 × 78 m, 6 vertices. About 400 m north of Sukhumvit. [MEASURED]
- Frontage: only an **unnamed service lane** (0 m). Soi 27 is 97 m away, Soi 31 158 m, Soi Phrom Chit 163 m. [MEASURED]
- Imagery (Mar 2026): open surface parking. A cleared or open plot lies to the SW. [MEASURED visually]
- Neighbours: Baan Siri 31 (24 fl) 72 m east, a 10-storey building, and low-rise houses.
- Why it is a good demo:
  - In the Soi 21–39 stretch.
  - Shows the **access/frontage problem**: a deep plot reached only by a narrow lane, which is the classic Bangkok constraint and echoes Ashton Asoke.
  - Mixed tower and house neighbours.
- Caveats: ownership and redevelopment intent are unknown; it is an operating car park. [UNVERIFIED]

### Rejected or stale OSM leads [MEASURED]
- way/1200328161 (`landuse=construction`, 2,899 m², Sukhumvit south side next to EmSphere): the imagery shows a **built tower**, so the tag is stale.
- way/341387681 (`amenity=parking`, last edited 2015, beside Terminal 21 / Asok Montri): the imagery shows a tower and construction, so the tag is stale.
- Other small lots, west of Asok and outside the core corridor:
  - way/1305948713 (`landuse=brownfield`, 3,368 m², Soi 8)
  - way/1347030545 (`greenfield`, 1,254 m², Soi 8)
  - way/1359341105 (`meadow`, 1,654 m², Soi Suk Chai / Soi 14)

### Market context [UNVERIFIED, from listings and search snippets]
- Asking prices: about 600k–900k THB per sq. wah inside sois (e.g. a 279 sq. wah plot on Soi 39 at about 900k/sq. wah, in the brown high-density zone, on a 7 m road). About 2.2M per sq. wah near EmQuartier. Bangkok Post cites main-road plots at 2.5–2.9M per sq. wah.
- SC Asset's "Still Sukhumvit 20" (about 1 rai, 29–30 floors, completion around 2028) sits between Asok and Phrom Phong (https://www.siamrealestate.com/detail/bangkok/apartment-condo/foreign-freehold/still-sukhumvit-20). It is a possible "recently sold plot" story, but I did not locate its polygon.

---

## 7. Risks
1. **Height accuracy:**
   - Only 18% of OSM buildings (34% by area) have heights or levels.
   - OpenFreeMap defaults 85.5% of building rings to 5 m.
   - Overture adds no heights.
   - Low-rise context will be guessed, so label it as estimated.
2. **Overpass reliability:** the public instances were at capacity for the whole session. Never depend on them at runtime.
3. **Zoning:**
   - No machine-readable official layer, and Thai government GIS hosts are unreachable from abroad.
   - The plan is changing (4th revision expected around 2027).
   - Hand-digitised zones need clear provenance and a disclaimer.
4. **Cadastre:** not available. User-drawn plots are not legal boundaries.
5. **Imagery terms:** using Esri's keyless URL in a public or commercial app is a grey area. Get a Location Platform key and show the attribution. Imagery accuracy is ±8.5 m and tall buildings lean.
6. **Provider continuity:** OpenFreeMap has no SLA. Keep the style URL configurable and consider self-hosted PMTiles.
7. **ODbL share-alike:**
   - Displaying tiles or rendering is a "Produced Work", which needs attribution only.
   - Publishing a downloadable derived database (e.g. a cleaned building GeoJSON with added heights) must be under ODbL.
8. **Candidate plots** may be built on or sold at any time. Re-check the imagery date and news before a demo.
