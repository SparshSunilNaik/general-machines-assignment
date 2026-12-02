# Plot Feasibility: Bangkok (zone ย.10)

**Live:** https://general-machines-assignment-tau.vercel.app/. Open to anyone; it deploys automatically from `main`.

Draw a plot on a real map of Sukhumvit (Asok to Phrom Phong), mark the road it faces, set the road's legal right-of-way, and choose a building type (condominium, hotel or office). The tool then shows:

- **The rules that apply.** Zoning FAR and OSR from the Bangkok Comprehensive Plan B.E. 2556, and building-control setbacks, height, open space, access and parking. Each rule shows its value for *this* plot and its Thai legal source.
- **The allowed space, in 3D on the real site.** It is computed storey by storey from the plot's real outline, separately for **low-rise (< 23 m)** and **high-rise**, because the 23 m / 10,000 m² threshold changes which rules apply.
- **Three concept designs:** a low-rise block, a podium and tower, and a slab stepped along the 2:1 height plane. Each is re-checked by an independent checker that gives **PASS / CONDITIONAL / FAIL / UNRESOLVED** for every rule, and the floor areas add up storey by storey.

Changing the plot, frontage, road width or building type recomputes everything in a Web Worker in about 20–30 ms, with no reload.

> Feasibility estimate, not a permit opinion. Rules as of **2 Dec 2026**. Verify with the BMA and a licensed architect.

## Why results are rarely a plain "PASS"

A check reports PASS only when the rule comes from a primary legal source **and** every input it uses is verified. Road widths from BMA's GIS are indicative, so they become an interval (±1.5 m). Each rule is evaluated at its own worst case. A threshold that falls inside that interval is shown as **UNRESOLVED**, with the reason. For example, on the demo plot Soi 22's right-of-way is 9.5–12.5 m, which straddles MR33's 10 m minimum for high-rise access.

Enter a surveyed width, and confirm the route to the connecting road, to resolve these checks. See [DECISIONS](docs/DECISIONS.md) D5, D12, D22 and D28.

## Documentation

| Doc | What it holds |
|---|---|
| [RESEARCH.md](docs/RESEARCH.md) | Legal status, every rule with Thai text, clause, URL and confidence, data sources, the demo plot, corrections made |
| [DECISIONS.md](docs/DECISIONS.md) | 29 legal and modelling decisions and 8 stack decisions, each with its reason |
| [RISKS.md](docs/RISKS.md) | Where a calculation could be wrong, and what the tool shows when it is unsure |
| [PLAN.md](docs/PLAN.md) | Architecture, algorithms, acceptance checklist |
| [PERFORMANCE.md](docs/PERFORMANCE.md) | Measured frame rate and recompute times |
| [spec/rules-spec.ts](spec/rules-spec.ts), [src/contracts](src/contracts) | Typed rule spec and the frozen engine and map contracts |
| [docs/research-notes](docs/research-notes) | Raw research notes and the scripts used to verify claims against live official services |

## How it works

```
React app (src/app) ── state, panels, Web Worker client
   │                         │  EngineInput → EngineResult (src/contracts/engine.ts)
   ▼                         ▼
SiteMap (src/map)        Engine (src/engine, pure TS, in a Worker)
 MapLibre + OpenFreeMap    project WGS84 → UTM 47N (proj4)
 terra-draw (edit plot)    zone = plot ∩ BMA zoning polygons (not the centroid)
 baked OSM buildings       envelope per storey = plot − ⋃ rule bands(h)   [MultiPolygon]
 three.js custom layer     designs: low-rise block / podium + tower / stepped slab
   (envelope + massing)    independent checker re-derives every number from storey geometry
```

- **Envelope rules** (each is a band removed from the plot at height *h*):
  - MR55 ข้อ 41 road setback (6 m from the centreline below 10 m; W/10 from the boundary for 10–20 m; 2 m above 20 m);
  - MR55 ข้อ 44 2:1 height plane;
  - MR55 ข้อ 50 openings distance;
  - BMA 2544 all-round space;
  - MR33 ข้อ 4 6 m high-rise distance (as amended by MR50).
- **Capacity and compliance checks:** FAR ≤ 8 and OSR ≥ 4 % × GFA (plan ข้อ 17), 30 % open space, 50 % permeable, the MR33 ข้อ 2 access route test, the 6 m fire road, the BMA road-facing façade rule, parking (BMA ข้อ 84), the EIA trigger, and use permission for hotels and offices (ข้อ 17, 36, 37).
- **Site data** is baked into `public/data` with a manifest of sources, dates and licences:
  - BMA zoning polygons (2556 plan);
  - BMA road widths;
  - 8,667 OSM buildings (only 18 % have measured heights; **estimated heights are drawn in a lighter style**, never presented as measured);
  - BTS and MRT platforms.

  No rule depends on a live external service.

## Run locally

```bash
npm ci
npm run dev          # http://localhost:5173
npm run check        # typecheck + unit/acceptance tests + build
npx playwright install chromium && npm run test:e2e   # real-browser e2e + perf (SwiftShader WebGL)
npm run bake         # re-fetch BMA/OSM data into public/data (optional)
```

## Tests

| Suite | What it proves | Result |
|---|---|---|
| Vitest: engine unit and property tests (`src/engine/**/*.test.ts`) | Geometry primitives, golden Soi 22 values, thresholds (22.99 vs 23.00 m, 9,999.99 vs 10,000 m², 30,000 vs 30,000.01 m², roads at 9.99/10/20/20.01 m), fast-check on star, L and U plots | 545 / 545 with the suite below |
| Vitest: black-box acceptance (`tests/acceptance`) | An independent oracle (its own projection and clipping) for containment and area conservation; invariants across 16 scenarios; validation (bow-tie, slivers, 1 m² plot); the honesty property "unverified input ⇒ no PASS"; zone-straddling plots; a point-in-polygon containment check with no clipping | (included above) |
| Playwright e2e (`tests/e2e`, real Chromium) | Draw and edit a concave plot, building-type switch, survey plus route verification, bow-tie error, 30 rapid edits leave no stale result, rule toggles, 390 px layout; the `/submission` page (200, seven parts in order, no contact data, print layout) | 14 / 14 |
| Playwright perf (`tests/perf`) | Recompute round trip (p95 < 100 ms) and drag frame rate (60 fps on an Apple M4 GPU) | 2 / 2 |

## Known limitations

- **One zone, done properly: ย.10.** Other zones show the GIS FAR and OSR but are marked CONDITIONAL, and plots in two zones are flagged for manual review.
- **No cadastre:** the plot is drawn on imagery. FAR uses the deed area when it is entered.
- **No water or canal frontage input.**
- **Basements are not modelled.** Parking is stacked above ground.
- **Parking is sized by area per stall, not by a stall layout.**
- **Interpretations are shown as INTERPRETATION** (e.g. the façade rule, station distance to the farthest point of the plot). Unread corridor ordinances and the draft BTS safety zone are listed in RESEARCH §10.

## Data and licences

- Map data © OpenStreetMap contributors (ODbL).
- Basemap: OpenFreeMap © OpenMapTiles.
- Zoning and road widths: BMA City Planning Department GIS (สำนักการวางผังและพัฒนาเมือง), which states no licence.
- Satellite (optional): Esri, Vantor, Earthstar Geographics.
