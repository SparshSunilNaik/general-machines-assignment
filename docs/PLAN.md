# Architecture and implementation plan

Inputs to this plan: [RESEARCH.md](RESEARCH.md), [DECISIONS.md](DECISIONS.md), [RISKS.md](RISKS.md), [`spec/rules-spec.ts`](../spec/rules-spec.ts).
Deadline: **Fri 4 Dec 2026, 22:48 IST**. Plan written Wed 2 Dec, 23:30 IST, with about 47 h left.

## 1. Architecture

```
┌──────────────────────────── Browser (static site on Vercel) ────────────────────────────┐
│  UI (React + TS)                                                                         │
│   ├─ Map: MapLibre GL  ── basemap (OpenFreeMap) + context buildings (fill-extrusion,      │
│   │                       baked GeoJSON; estimated heights styled differently)           │
│   ├─ Draw/edit plot: terra-draw  →  plot ring (WGS84)                                    │
│   ├─ 3D layer: three.js custom layer → envelope slices + design massing                  │
│   └─ Panels: inputs (road ROW, type, deed area) · rules · designs · checklists · GFA     │
│                        │ postMessage (plot, inputs)          ▲ results (≤ 50 ms)          │
│  Engine (Web Worker, pure TS, no DOM) ────────────────────────┘                          │
│   1. project  WGS84 → UTM 47N (proj4)                                                    │
│   2. zone     plot ∩ baked BMA zoning polygons → parts, manual-review flag               │
│   3. rules    resolve applicable rules for zone × type × inputs (from rule data)         │
│   4. envelope per storey: plot − ⋃ exclusion bands(h)  [MultiPolygon]  × {low, high}     │
│   5. designs  generator → candidate massing (per-storey polygons + uses)                 │
│   6. checks   independent checker → CheckResult[] with statuses (spec/checkStatus)       │
│  Data (baked at build time, versioned, with fetch date + source)                         │
│   zoning_2556.geojson · roads_row.geojson · context_buildings.geojson · platforms.geojson │
└──────────────────────────────────────────────────────────────────────────────────────────┘
Build-time scripts (Node): fetch BMA GIS + OSM extract → simplify → public/data/*.geojson
```

### Module layout

```
src/
  engine/            # pure, unit-tested, no DOM
    geo/             project.ts, polygon.ts (polyclip wrappers, area, validity), bands.ts (capsules)
    rules/           data/zone_y10.ts, data/building_control.ts (citations), resolve.ts
    envelope.ts      per-storey allowed footprints, both regimes
    designs/         lowrise.ts, podiumTower.ts, inscribedRect.ts
    checks/          far.ts, openSpace.ts, containment.ts, access.ts, parking.ts, use.ts, eia.ts …
    status.ts        checkStatus / overallVerdict (from spec)
    worker.ts
  ui/                Map.tsx, ThreeLayer.ts, Panels/*, store.ts (zustand)
  data/              loaders for baked GeoJSON
scripts/             bake-zoning.ts, bake-roads.ts, bake-context.ts
tests/               unit (vitest + fast-check), e2e (playwright)
```

## 2. Core algorithms

- **Exclusion bands.**
  - A band of width s along an edge is the segment buffered by s with round caps, approximated by a 16-segment arc. Equivalently, every point whose distance to the edge is less than s.
  - The bands of all rules active at height h are unioned, then subtracted from the plot. The result can be a MultiPolygon with holes, and it is kept as one.
- **The 2:1 plane** for a frontage with ROW W: at storey top h, the band width is max(0, h/2 − W) along that frontage edge. W is taken at its interval minimum.
- **Road setback.** s(W) = W < 10 ? 6 − W/2 : W ≤ 20 ? W/10 : 2, taken at the worst case over the width interval.
- **Regimes.**
  - *Low-rise:* storeys only while the top is under 23 m. Bands: G1, G2, G3, G4 (2 m or 3 m by height), G5.
  - *High-rise:* adds G6 (6 m on every edge, including basements). G4 does not apply at H ≥ 23 m.
  - All of these are already per-storey functions of h.
- **Designs** (at least 2 per regime where feasible):
  1. **Low-rise block:** the footprint is the low-rise allowed footprint, reduced if needed to meet open space. Storeys are stacked to just under 23 m, with GFA capped at the lower of FAR and 10,000 m².
  2. **Podium + tower (high-rise):**
     - The podium carries parking and amenity on 2–4 storeys.
     - The tower floorplate is the largest inscribed rectangle in the allowed footprint at tower level. Orientation is searched over 0–180° in 5° steps. Depth is capped at about 22 m for a double-loaded condo corridor.
     - Upper floors are cut back where the 2:1 plane bites.
     - Storeys are added until GFA reaches FAR × land area.
  3. **Optional slab/stepped variant:** steps along the 2:1 plane.

  Parking is solved as a fixed point: units → required stalls → parking area (30 m² per stall) → counted in GFA → fewer residential storeys. This converges in 3–5 iterations.
- **Checker:** re-derives every number from the design's per-storey polygons and the rule data. It never trusts the generator's own numbers. Statuses come from `checkStatus()` in the spec.
- **Floor areas add up.** The GFA table lists each storey with its gross area, balcony and use, plus the sum. A unit test asserts sum = reported GFA = FAR × land when the design is at full FAR.

## 3. Prioritised implementation plan

| P | Milestone (commit to `main` at each) | Hours | Done when |
|---|---|---|---|
| **P0** | Scaffold: Vite + React + TS strict, ESLint, Vitest, Playwright, pinned dependencies, CI script. Deploy an empty page to Vercel. | 1.5 | A public URL loads. |
| **P0** | Bake scripts: BMA zoning (corridor plus a 1 km buffer), BMA road ROW, OSM context buildings and platforms, each with a provenance JSON. | 2.5 | `public/data/*.geojson` committed with source and date. |
| **P0** | Engine geometry: projection, polygon validity, capsule bands, MultiPolygon booleans, areas. Property tests on random concave polygons. | 4 | Tests green; band ⊂ plot; areas exact to 0.01 m². |
| **P0** | Rules data (ย.10 + building control, with citations), `resolve`, envelope for both regimes. | 4 | Golden test on the Soi 22 plot: per-storey footprints match hand calculation. |
| **P0** | Map + drawing + live loop: terra-draw plot, frontage-edge picker, ROW input with source, building-type switch, worker round trip. | 5 | Dragging a vertex updates results in < 50 ms with no reload. |
| **P0** | 3D: three.js custom layer, per-storey envelope slices (translucent), context buildings with estimated-height styling. | 5 | The envelope sits correctly on the real site, among real buildings. |
| **P1** | Designs: low-rise block, podium + tower, parking fixed point. | 6 | Two designs or more per plot, or a clear explanation of why one regime is infeasible. |
| **P1** | Independent checker plus the checklist UI (PASS / CONDITIONAL / FAIL / UNRESOLVED, with reasons and citations), and the GFA table. | 5 | All checks C1–C9 and the zone-split flag shown; no unconditional PASS from estimated inputs (test). |
| **P1** | Rule toggles: switch each envelope rule on and off to show what it removes (the brief's "each rule visibly changes it"). | 2 | Each toggle visibly changes the envelope and is covered by an e2e test. |
| **P2** | Polish: client-ready layout, legend, units (m², rai-ngan-wah), empty and error states, keyboard and mobile fallback, attribution, disclaimer. | 5 | Manual review on a laptop at 1366×768 and 1920×1080. |
| **P2** | Break-it pass: self-intersection, slivers, a 1 m² plot, a 10 ha plot, a plot across a zone boundary, a plot with no frontage, a 0 m ROW, rapid dragging, offline mode. | 3 | Every case has a test or a documented behaviour. |
| **P3** | Stretch: corner-plot ข้อ 46 mode, Google Open Buildings heights, a second zone (พ.5), PDF export. | — | Only if P0–P2 are done. |
| — | Submission prep: doc structure, link checks, transcript redaction (the write-up itself is yours). | 4 | All four submission URLs open without sign-in. |

Total for P0–P2 is about 48 h of agent-assisted work, compressed by running independent tracks in parallel: engine, UI/3D, and bake scripts. Target: **P0 done by Thu 3 Dec 14:00 IST, P1 by Thu 23:00, P2 by Fri 14:00, buffer until 22:48.**

## 4. Acceptance checklist

- [ ] Any polygon can be drawn, including concave and irregular ones. Self-intersections are rejected with a message.
- [ ] Changing the plot, frontage, ROW or building type recomputes everything live, with no reload.
- [ ] The rules panel shows each rule with its value, citation (instrument, clause) and confidence tag.
- [ ] The envelope follows the real outline. Each envelope rule can be toggled, and toggling changes the 3D shape.
- [ ] Low-rise and high-rise envelopes are both available.
- [ ] At least 2 designs per plot, each with a full checklist and a GFA table whose storeys sum to the total.
- [ ] FAR, OSR and open space are computed from the design's GFA, never from the envelope.
- [ ] No check shows PASS when it depends on an estimate, an unverified rule or a secondary source.
- [ ] Plots spanning two zones are flagged for manual review, based on polygon intersection.
- [ ] Real context: nearby buildings and roads are shown in 3D, with estimated heights distinguishable.
- [ ] Recomputation takes ≤ 50 ms for the demo plot; the map stays at 60 fps while dragging on a normal laptop.
- [ ] Rule-critical data is baked in, so the tool still works if BMA or Overpass are down.
- [ ] Unit, property and e2e tests pass in CI; the break-it cases are documented.
- [ ] The public URL, public repo, doc and résumé all open without sign-in.

## 5. How implementation is run (transcript hygiene)

Part 4 of the brief asks for the **research and planning** transcripts, not the coding ones. The research session (this one) therefore ends here. Implementation runs in **separate Claude Code sessions** in this repo, with parallel subagents for the independent tracks (engine / UI + 3D / bake scripts) in their own git worktrees, merged to `main` at each milestone. Kick-off prompt: [IMPLEMENTATION_BRIEF.md](IMPLEMENTATION_BRIEF.md).
