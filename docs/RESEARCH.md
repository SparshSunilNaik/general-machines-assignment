# Research: what can be built on a plot in Bangkok's ย.10 zone

Research date: **2 December 2026**. Scope: one zone, **ย.10 (high-density residential)** of the Bangkok Comprehensive Plan B.E. 2556, on Sukhumvit between Asok and Phrom Phong. Building types: condominium (primary), hotel, office.

Full working notes, with every Thai quote, are in [`research-notes/`](research-notes/): A = city plan, B = building control, C = site data. The scripts used to test claims against live official services are in [`research-notes/scripts/`](research-notes/scripts/). Decisions are in [DECISIONS.md](DECISIONS.md) and risks in [RISKS.md](RISKS.md). The typed contract is [`spec/rules-spec.ts`](../spec/rules-spec.ts).

## Confidence tags

| Tag | Meaning |
|---|---|
| **VERIFIED-primary** | Read in the Gazette text, an official facsimile, an official consolidation, or an official live service. |
| **SECONDARY-only** | A professional consolidation, mostly the Association of Siamese Architects (ASA). Not checked against the Gazette, because ratchakitcha.soc.go.th returned 403 to automated access. |
| **INTERPRETATION** | The law text is verified; how it applies here is our reading. |
| **UNVERIFIED** | Believed true, but no adequate source found. |

---

## 1. Which plan is in force (as of 2 Dec 2026)

| Fact | Source | Tag |
|---|---|---|
| The **Bangkok Comprehensive Plan B.E. 2556** (กฎกระทรวงให้ใช้บังคับผังเมืองรวมกรุงเทพมหานคร พ.ศ. ๒๕๕๖) is the plan in force. Royal Gazette vol. 130 no. 41 ก, 16 May 2013; errata in vol. 130 no. 91 ก, 9 Oct 2013. | [ASA Gazette facsimile](http://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf) | VERIFIED-primary |
| The Town Planning Act B.E. 2562, **s.111**, keeps plans that were in force on the eve of the Act in force until they are replaced. | [cpa62.pdf](http://download.asa.or.th/03media/04law/cpa/cpa62.pdf) | VERIFIED-primary |
| Only amendment since: **BMA Ordinance B.E. 2569**, Royal Gazette vol. 143 special no. 66 ง, 13 Mar 2026, in force 14 Mar 2026. It changes the factory lists and adds ข้อ 33/1 (state medical facilities). **It changes no FAR, OSR or residential rule.** | [bb69-bma.pdf](https://download.asa.or.th/03media/04law/cpa/bb69-bma.pdf) | VERIFIED-primary |
| The **4th revision is a draft.** It was approved by the provincial committee on 9 Apr 2026 and posted for 90 days of objections, 10 Aug to 9 Nov 2026 (one source says 7 Nov). It has not been gazetted. The press expects 2027. | [plan4bangkok.com/process](https://plan4bangkok.com/process/), [Thai PBS](https://policywatch.thaipbs.or.th/article/agriculture-62), [ThaiPR](https://www.thaipr.net/general/3696633) | SECONDARY-only |

**The draft renumbers every zone.** In it, this corridor becomes ย.15 (FAR 8, OSR 5 %), so the tool stores `plan: 'BKK_2556'` on every zone code. **Open:** confirm in a browser that ratchakitcha has no 4th-revision notice.

## 2. Zone ย.10: capacity rules (the plan, ข้อ 17)

> (๑) มีอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินไม่เกิน ๘ : ๑ … (๒) มีอัตราส่วนของที่ว่างต่อพื้นที่อาคารรวมไม่น้อยกว่าร้อยละสี่ แต่อัตราส่วนของที่ว่างต้องไม่ต่ำกว่าเกณฑ์ขั้นต่ำของที่ว่างอันปราศจากสิ่งปกคลุมตามกฎหมายว่าด้วยการควบคุมอาคาร … และให้มีพื้นที่น้ำซึมผ่านได้เพื่อปลูกต้นไม้ไม่น้อยกว่าร้อยละห้าสิบของพื้นที่ว่าง

In English:
- **FAR ≤ 8 : 1.**
- **OSR ≥ 4 %** of total floor area, and never below the building-control minimum.
- **≥ 50 % of the open space must be permeable**, for planting trees.
- **Subdividing a plot does not reset either limit:** they apply to the original plot as a whole. VERIFIED-primary.

**Definitions (ข้อ 4):**
- **FAR** = total floor area of *all storeys of all buildings* ÷ land area of the building site.
- **OSR** = *uncovered* open space on the site ÷ that same total floor area.

So the **required open space scales with the design's GFA**: 0.04 × GFA. At full FAR that is 32 % of the land. VERIFIED-primary.

**Checked against BMA's official GIS** (`cpudgiapp.bangkok.go.th/…/GI_Platform/BMAGI_Planing/MapServer/1`, queried 2 Dec 2026):

| Area | Zone | FAR | OSR |
|---|---|---|---|
| Asok, east side | พ.5-3 | 10 | 3 % |
| Soi 23 | พ.5-3 | 10 | 3 % |
| Soi 31 | ย.10-4 | 8 | 4 % |
| Phrom Phong, south side | ย.10-7 | 8 | 4 % |
| Soi 39 | ย.10-4 | 8 | 4 % |

The GIS attributes match the Gazette text.

**Use rules in ย.10 (ข้อ 17 para 2), by building type:**

| Type | Rule | Tag |
|---|---|---|
| Condominium (อาคารอยู่อาศัยรวม) | **No size or road-width condition** in ย.10. (Contrast ย.3–ย.7 and พ.1–พ.3, which have them.) | VERIFIED-primary |
| Hotel | Over **80 rooms**: prohibited unless on a public road with a right-of-way (ROW) ≥ **12 m** per ข้อ 36, **or** within **500 m of a mass-transit station platform** (ข้อ 37: measured from the platform boundary). | VERIFIED-primary |
| Office | Over **10,000 m²**: same conditions (ROW ≥ 12 m, or within 500 m of a station). | VERIFIED-primary |

**ข้อ 36, "fronting a road" for the ≥ 12 m class:** the plot needs one side ≥ 12 m on that road, the road must continuously connect to public roads with ROW ≥ 12 m at one end and ≥ 8 m at the other, and the plot must be within 200 m of the ROW edge. VERIFIED-primary.

**FAR bonuses (ข้อ 52–57):** each is up to +20 %, combined ≤ +20 %.

| Clause | Bonus |
|---|---|
| ข้อ 52 | Affordable housing |
| ข้อ 53 | Public open space (public buildings only) |
| ข้อ 54 | Park-and-ride (public buildings only) |
| ข้อ 55 | Rainwater retention (+5 % per 1 m³ / 50 m² of land) |
| ข้อ 56 | Green-building certification |

**Excluded from compliant results (D9).** Eligibility can't be established from the tool's inputs, and "+20 %" = ×1.2 is unconfirmed.

**Plots in two zones:** the plan, the 2569 amendment and the Act sections read are all silent (negative finding, VERIFIED-primary). One practitioner source says to assess each part under its own zone (SECONDARY-only). Whether floor area may be pooled is **unresolved** → the tool flags these plots for manual review (D3).

**BMA GIS limitations** (VERIFIED-primary, from the service metadata):
- No disclaimer, no accuracy statement, no licence. Copyright: สำนักผังเมืองกรุงเทพมหานคร.
- The legal map is 1:75,000, where a 0.5 mm line is about 37 m on the ground. Legally precise boundaries are the written descriptions in the annex (e.g. "a line parallel to and 200 m from the Asok Montri ROW edge").
- **Polygon test:** a plot straddling พ.5-3 and ย.10-4 sampled at its centroid returned only ย.10-4. Intersecting the polygon returned 76.8 % ย.10-4 and 23.2 % พ.5-3, and the shares summed to 100 % (no gaps). Script: `zone_polygon_straddle_test.py`.
- **Browser access:** CORS allows browser GET requests. The POST preflight returns 403, so the app must use GET only.

## 3. Building control: rules that shape the envelope

The governing instruments are:
- **MR55**: Ministerial Regulation No. 55 (B.E. 2543) under the Building Control Act 2522.
- **BMA 2544**: Bangkok Building Control Ordinance B.E. 2544.
- **MR33**: Ministerial Regulation No. 33 (B.E. 2535), as amended by MR50 (2540) and others.

| # | Rule | Text (key) | Applies to | Geometric effect | Tag |
|---|---|---|---|---|---|
| G1 | **Road setback**, MR55 ข้อ 41 para 2; BMA ข้อ 50 | Road < 10 m: **6 m from the road centreline**. 10–20 m: **W/10 from the ROW edge**. > 20 m: **2 m from the ROW edge**. BMA allows nothing in the setback except a fence ≤ 2 m. | Buildings > 2 storeys or > 8 m (every condo) | Exclude a band of width s(W) along each road frontage. For W < 10 the band is 6 − W/2 from the plot edge. | VERIFIED-primary |
| G2 | **Waterway setback**, MR55 ข้อ 42 | Waterway < 10 m: 3 m. ≥ 10 m: 6 m. Lake: 12 m. Measured from the waterway boundary. | All | Band along canal edges | VERIFIED-primary |
| G3 | **2:1 height plane**, MR55 ข้อ 44; BMA ข้อ 49 | Height at **any point** ≤ 2 × horizontal distance, measured perpendicular, to the **far boundary of the nearest public road**. Height is measured from road level. | All | At height h, exclude points within (h/2 − W) of the frontage. A stepped, sloped envelope. | VERIFIED-primary |
| G3a | Corner plots and plots between two roads, MR55 ข้อ 45–46 | The wider road may govern. The building's length along the narrower road must be ≤ 60 m. | Corner and through plots | Optional mode (D8) | VERIFIED-primary text, INTERPRETATION of method |
| G4 | **Openings to boundary**, MR55 ข้อ 50 | Walls with openings or balconies: ≥ 2 m (building ≤ 9 m) or ≥ 3 m (> 9 m or storey ≥ 3). Solid walls: 0.5 m. | H < 23 m | Band along non-road edges. We assume openings on every side (A6). | VERIFIED-primary |
| G5 | **All-round open space**, BMA | ≥ 1 m (H ≤ 15 m) or ≥ 2 m (H > 15 m) around the building | Bangkok | Band along all edges | VERIFIED-primary |
| G6 | **High-rise / extra-large distance**, MR33 ข้อ 4 (MR50) | The outermost extent, **above or below ground**, ≥ **6 m** from other land and public roads | H ≥ 23 m or GFA ≥ 10,000 m² | 6 m band on every edge, for basements too | SECONDARY-only (official mirror unreachable) |

**Effect of rule G1 on candidate plot B (Soi 22, ROW 11.0 m):** the 10–20 m band applies, so the setback is 1.1 m from the ROW edge. If the ROW were 9.9 m instead, the setback would be 6 m from the centreline, i.e. 1.05 m from the edge. That is almost the same, but the high-rise access rule (C6) would then fail outright.

## 4. Building control: checks on a design

| # | Check | Requirement | Tag |
|---|---|---|---|
| C1 | **Open space by type** | Condo: max(**30 % of land** [BMA ข้อ 52], **30 % of largest floor** [MR55 ข้อ 33], zoning **OSR × GFA**). MR33 ข้อ 6 adds 30 % of land for high-rise. **Hotel and office: 10 %** under each rule, but a hotel may count as "residential" → **10 % vs 30 % unresolved**; evaluated at 30 % (worst case), and a hotel that passes only at 10 % shows UNRESOLVED. | VERIFIED-primary (MR33: SECONDARY) |
| C2 | Rear walkway | Hotels and offices need a 2 m uncovered rear walkway (BMA ข้อ 52(7)); condos do not. | VERIFIED-primary |
| C3 | **FAR** | GFA ≤ min(zone FAR, 10 : 1 national cap for high-rise [MR33 ข้อ 5]) × land area | Zoning VERIFIED; MR33 SECONDARY |
| C4 | **Façade facing the road** (BMA ข้อ 52(6), 53) | The road-facing façade must be > 1/8 of the building perimeter and within 20 m of the road; otherwise a 12 m front open space spanning 1/6 of the perimeter. | VERIFIED-primary |
| C5 | **Parking** (BMA ข้อ 84) | Condo: 1 per unit ≥ 60 m². Hotel: 10 for the first 30 rooms, then 1 per 5 rooms up to 100, then 1 per 10. Office: 1 per 60 m² (excluding toilets and lifts). Large buildings: max(1 per 120 m², sum by use). MR7 is computed too and the larger figure used. Stall 2.4 × 5.0 m, aisle 6 m at 90°. | VERIFIED-primary (BMA); whether the 120 m² GFA basis includes parking is unresolved |
| C6 | **High-rise access** (MR33 ข้อ 2, as amended) | Plot frontage ≥ 12 m on a **public** road with ROW ≥ 10 m (≥ 18 m if GFA > 30,000 m²) | SECONDARY-only |
| C7 | **6 m fire road** (MR33 ข้อ 3) | 6 m uncovered road around the building; whether it must form a complete ring is **unresolved**. Also fire-truck pad 3 × 10 m, ambulance bay, 10 × 10 m roof refuge. | SECONDARY-only |
| C8 | **EIA trigger** (informational, not a fail) | Condo ≥ 80 units or ≥ 4,000 m² usable; hotel ≥ 80 rooms or ≥ 4,000 m²; office ≥ 23 m or ≥ 10,000 m² (2566 MoNRE notification) | VERIFIED-primary (2561 text); 2566 via ONEP |
| C9 | Area ordinances | Benchakitti Park area 1: buildings > 23 m banned. Not near ย.10-4/7. The Ratchada–Sukhumvit, Ekkamai and On Nut corridor ordinances are scanned PDFs we did not read. The BTS safety-zone regulation (≥ 3 m + 10 m from the structure) is a **draft** (Cabinet, 22 Sep 2026). | Partly UNVERIFIED |

## 5. What counts as floor area

The plan **does not define floor area** (negative finding, VERIFIED-primary). Its only floor-area carve-out is ข้อ 54's bonus public parking, which implies that **ordinary parking counts**.

We use **BMA 2544 ข้อ 5(62)**: «พื้นที่ของพื้นของอาคารทุกชั้นที่บุคคลเข้าอยู่หรือเข้าใช้สอยได้ภายในขอบเขตด้านนอกของคาน… หรือ…ผนัง… และหมายความรวมถึงเฉลียงหรือระเบียงด้วย». That is: the area of every storey people can occupy, measured to the outer edge of beams or walls, including verandas and balconies. VERIFIED-primary text.

| Item | Treatment |
|---|---|
| Balconies, corridors, parking floors, ramps, basements | **Counted** |
| Open roof deck, shafts and voids | **Excluded** |

Applying this definition to the plan's FAR is an **INTERPRETATION**, so the UI shows each line item (D10).

## 6. Road width = legal right-of-way (เขตทาง), not carriageway

The plan never defines เขตทาง, but always measures from "ริมเขตทาง" (the ROW edge). MR55 uses เขตถนน (the road boundary). We therefore use the **legal ROW** (INTERPRETATION; consistent across both instruments).

| Road | Plan road list (legal class) | BMA road GIS `ROAD_WIDTH` (ROW) / `SURFACE_WIDTH` | OSM | Conclusion |
|---|---|---|---|---|
| Sukhumvit | ≥ 30 m (list 14, item 75) | **31.0** / 22.1 (+4.4 + 4.4 footpaths) | Two carriageways, ~22 m kerb to kerb (our estimate) | OSM gives the **carriageway** (22 m); the legal ROW is 31 m. Using OSM would understate the 2:1 plane by 18 m. |
| Soi 21 (Asok Montri) | 16.00–29.99 m (list 13) | 13.5 / 13.5 (footpaths 0, a data error) | 2–6 lanes per direction | **Conflict.** The listed class governs for listed roads; the GIS value is indicative only. |
| Soi 39 (Phrom Phong) | 16.00–29.99 m; also planned road ข 38, **to be widened to 16 m** | — | 2 lanes | The planned ROW line is used as the road boundary (ข้อ 36, last paragraph). |
| **Soi 22** (Sai Nam Thip) | **Not listed** (checked lists 11–14 ourselves) | **11.0** / 7.5 (+1.5 + 2.0) | `unclassified`, no width | Only source is the BMA GIS, which is internally consistent. Use 11.0 m, marked CONDITIONAL, "verify from title deed / district". |

**BMA road data has known quality issues:** ROW narrower than surface on Soi 25 and Soi 19, and some nulls. Script: `bma_road_row_query.py`. Source priority (D4): user survey > plan list class > BMA GIS > OSM estimate.

## 7. Station distance (for the hotel and office conditions)

ข้อ 37 measures **from the platform boundary**. Measured with OSM `railway=platform` ways (script: `station_platform_distance.py`):
- Candidate plot B's centroid is **446 m** from the BTS Phrom Phong platform and 662 m from BTS Asok.
- The plot is about 60 m across, so its far corner is about 490 m away.
- "Plot located within 500 m": whole plot or any part? This is **INTERPRETATION** → evaluated at the plot's farthest point, and CONDITIONAL because platform geometry comes from OSM.
- MRT Sukhumvit's underground platforms are not mapped as ways in OSM, so the station node is used, flagged as approximate.

## 8. Site context data (measured 2 Dec 2026, bbox 13.728–13.742 N, 100.555–100.575 E)

| Source | Finding | Use |
|---|---|---|
| OSM buildings | 2,479 buildings. 2.6 % have `height`; 18.1 % have `building:levels`; 18.2 % have either (33.8 % by footprint area; 51 % of buildings > 1,000 m²) | Context massing. Height = `height`, else levels × 3.3 m, else **estimated (rendered differently)**. |
| Overture 2026-11-18 | 4,218 footprints; 10.4 % with height, all inherited from OSM | Optional footprint fill |
| OpenFreeMap tiles | No key, CORS open. 85.5 % of buildings default to 5 m `render_height`. Merged, no IDs. | Basemap only |
| Overpass API | 502/504 throughout the research. Its policy forbids use as an app backend. | **Build-time extract only** |
| BMA zoning and road GIS | Live ArcGIS REST, GeoJSON, CORS GET OK | Baked into the app at build time with fetch date; optional live re-check |
| Esri World Imagery | 0.5 m, captured 5 Mar 2026, ±8.5 m stated accuracy | Optional satellite toggle, with attribution |
| Google Open Buildings 2.5D Temporal | Thailand is listed; height raster with ~1.5 m MAE reported; 2016–2023; requires Earth Engine | Stretch goal to replace estimated heights ([source](https://sites.research.google/gr/open-buildings/temporal)) |
| DOL LandsMaps (cadastre) | Requires ThaiD; no open licence | Not used. **The user draws the plot.** |

**Attribution required:**
- "© OpenStreetMap contributors" (ODbL: any published derived database must also be ODbL)
- "OpenFreeMap © OpenMapTiles"
- Esri imagery credits
- BMA City Planning (no licence stated: risk R8)

## 9. Recommended demonstration location

**Primary: vacant plot on Soi Sukhumvit 22**, centroid 13.73252 N, 100.56539 E. About 3,350 m², nearly square, between Holiday Inn and EmSphere. Zone **ย.10-7** (GIS-verified).

Why it is the best demo:
1. **Every rule has visible work to do.** The soi is only **11.0 m** wide (BMA GIS):
   - the 2:1 plane is steep, so the tower must step back from the soi;
   - high-rise access needs ≥ 10 m, which passes by 1 m, so that check is CONDITIONAL on the ROW;
   - a hotel over 80 rooms fails the ≥ 12 m road route but may pass the 500 m station route (446–490 m from BTS Phrom Phong).
2. **The low-rise vs high-rise decision is real here.** Low-rise caps GFA below 10,000 m² (FAR ≈ 3.0 on 3,350 m²); full FAR 8 is 26,800 m², which forces high-rise with its 6 m setbacks and fire-road rules.
3. **Strong real context:** EmSphere (5-storey podium), RSU Tower (68 m), S31 (106 m), and Marriott Marquis (37 floors) about 250 m south. Their heights are tagged in OSM.
4. Small enough for instant recomputation, and its shape is simple enough to read. The tool's irregular-shape handling is demonstrated by editing its vertices live.

**Alternates:**
- **Sukhumvit × Soi 10 "TENTH Avenue"**, about 9,566 m², irregular corner plot, **พ.5-4**, outside ย.10. Useful later for a second zone and for the corner-plot rule (ข้อ 46).
- **Car park between Soi 27 and Soi 31**, ย.10-4, about 2,200 m². Its only access is an unnamed service lane, so it **shows the access failure**: no public-road frontage means high-rise is UNRESOLVED or FAIL. It echoes the Ashton Asoke case (Supreme Administrative Court, 27 Jul 2023).

Ownership and sale status of all three is UNVERIFIED. They are illustrations, not listings.

## 10. Not implemented, or implemented only as UNRESOLVED

1. Floor area pooling across zones (split plots) → manual review.
2. MR33 fire-road ring continuity → UNRESOLVED check.
3. Hotel open space at 10 % vs 30 % → evaluated at 30 %; UNRESOLVED if it passes only at 10 %.
4. Corridor ordinances (Ratchada–Sukhumvit 2530, Ekkamai 2540, On Nut 2535) → shown as UNRESOLVED when a plot is within 500 m of those roads.
5. BTS safety zone (draft) → warning within 13 m of the viaduct.
6. FAR bonuses → what-if only.
7. Treatment of machine rooms and shafts → toggles, labelled INTERPRETATION.
8. Aviation height limits → not modelled (none believed to bind inner Sukhumvit; UNVERIFIED).
9. Shadow, daylight and fire-egress design → out of scope.
10. Structural or economic feasibility → out of scope.

## 11. Corrections made during research (raw material for the transcript note)

1. **Zone assumption.** The initial plan assumed this corridor was commercial (พ.5). The GIS and the Gazette annex show it is mostly **ย.10**; พ.5 covers only about 200 m east of Asok.
2. **Road-setback bands.** The first brief, written from memory, stated "6–10 m road → 1/10 of the width". MR55 ข้อ 41 says < 10 m → 6 m from the centreline, 10–20 m → W/10, > 20 m → 2 m.
3. **"No machine-readable zoning exists".** The site-data agent claimed this after Thai hosts blocked it. Refuted by querying BMA's ArcGIS service directly. It works, including from a browser.
4. **Carriageway vs ROW.** OSM-derived road width (about 22 m for Sukhumvit) is the carriageway. The legal ROW is 31 m. Treating them as equal would systematically understate the envelope.
5. **Centroid zoning is wrong for boundary plots.** Shown with the straddle test: the centroid gave 100 % ย.10, while the true split was 77 % / 23 %.
6. **Official sources conflict.** For Soi 21, the BMA road GIS gives 13.5 m while the plan's list says 16–29.99 m. Rule adopted: the legal list governs for listed roads.

---

## 12. Regulatory correction pass (2 Dec 2026, about 23:40 IST)

User-supplied sources were checked:

| Source | Result |
|---|---|
| ocs.go.th law index item 13926 (MR33) | **200.** It links the **official Council of State consolidation**, "ค0004 กฎกระทรวง 2535-11-6 รวมไฟล์ถึงฉบับ 4.pdf" (38 pages: MR33 + MR42 + MR50 + MR69, Gazette facsimiles). Read visually, since pages 1–29 are scans. |
| wiangsacity.go.th MR50 PDF | 403 from our network. **Not needed:** MR50 is pages 21–24 of the OCS consolidation above. |
| webportal.bangkok.go.th BCO FAQ | 403 from our network. **Not read.** |
| data.go.th dataset dpw002 (road widths) | 403 (website and CKAN API). **Not read.** The BMA ROAD_BMA ArcGIS layer is the reachable equivalent. |
| Krisdika (Council of State) PDF of MR55 (yotathai mirror) | Read ข้อ 41 in full (below). |

### 12.1 MR33 as amended (VERIFIED-primary, OCS consolidation)

| Clause | Current text (instrument) | Effect on the model |
|---|---|---|
| ข้อ 1, "อาคารสูง" (MR33, 17 Feb 1992, RG 109/11) | «…มีความสูงตั้งแต่ ๒๓.๐๐ เมตรขึ้นไป การวัดความสูงของอาคารให้วัดจากระดับพื้นดินที่ก่อสร้างถึงพื้นดาดฟ้า…» | **The high-rise test uses height to the roof-deck floor**, not to the parapet or plant. `H_class ≥ 23.00 m` (inclusive). The 2:1 rule (MR55 ข้อ 44) uses height to the *highest part*, so **two height measures are needed**. |
| ข้อ 1, "อาคารขนาดใหญ่พิเศษ" | «…พื้นที่รวมกันทุกชั้นหรือชั้นหนึ่งชั้นใดในหลังเดียวกันตั้งแต่ ๑๐,๐๐๐ ตารางเมตรขึ้นไป» | Extra-large if **total floor area ≥ 10,000.00 m² *or* any single storey ≥ 10,000.00 m²** (inclusive). |
| ข้อ 1, "พื้นที่อาคาร" (replaced by **MR50 ข้อ 2**, RG 114/67 ก, 11 Nov 1997) | «พื้นที่ของพื้นของอาคารแต่ละชั้นที่บุคคลเข้าอยู่หรือเข้าใช้สอยได้ภายในขอบเขตด้านนอกของคานหรือภายในพื้นนั้น หรือภายในขอบเขตด้านนอกของผนังของอาคาร และหมายความรวมถึงเฉลียงหรือระเบียงด้วย แต่ไม่รวมพื้นดาดฟ้าและบันไดนอกหลังคา» | Floor area **includes balconies and verandas** and excludes the roof deck and stairs above the roof. The 1992 exclusion for machine rooms was **removed**. Now VERIFIED-primary for MR33's 10:1 cap; still INTERPRETATION for the plan's FAR. |
| ข้อ 1, "ที่ว่าง" (replaced by MR50 ข้อ 4) | «พื้นที่อันปราศจากหลังคาหรือสิ่งก่อสร้างปกคลุม … อาจจะจัดให้เป็นบ่อน้ำ สระว่ายน้ำ … หรือที่จอดรถ ที่อยู่ภายนอกอาคารก็ได้ และให้หมายความรวมถึงพื้นที่ของสิ่งก่อสร้างหรืออาคารที่สูงจากระดับพื้นดินไม่เกิน ๑.๒๐ เมตร และไม่มีหลังคา…» | Open space includes **open-air parking**, pools, and uncovered structures ≤ 1.20 m high. (The zoning OSR's "permeable ≥ 50 %" is a separate requirement.) |
| **ข้อ 2** (MR50 ข้อ 5) | Para 1 (GFA **≤ 30,000 m²**): «…ต้องมีด้านหนึ่งด้านใดของที่ดินนั้นยาวไม่น้อยกว่า ๑๒.๐๐ เมตร ติดถนนสาธารณะที่มีเขตทางกว้างไม่น้อยกว่า ๑๐.๐๐ เมตร **ยาวต่อเนื่องกันโดยตลอดจนไปเชื่อมต่อกับถนนสาธารณะอื่นที่มีเขตทางกว้างไม่น้อยกว่า ๑๐.๐๐ เมตร**». Para 2 (GFA **> 30,000 m²**): the same with **18.00 m**. Para 3: «ที่ดินด้านที่ติดถนนสาธารณะ … ต้องมีความกว้างไม่น้อยกว่า ๑๒.๐๐ เมตร ยาวต่อเนื่องกันโดยตลอดจนถึงบริเวณที่ตั้งของอาคาร และที่ดินนั้นต้องว่างเพื่อสามารถใช้เป็นทางเข้าออกของรถดับเพลิงได้โดยสะดวกด้วย» | **Access is a route test, not just the adjacent road.** (a) A plot side of ≥ 12 m on a public road with ROW ≥ 10 m (or ≥ 18 m). (b) That road keeps that ROW **continuously until it joins another public road of ≥ 10 m (or ≥ 18 m)**. (c) A ≥ 12 m-wide clear strip of the plot runs from the frontage to the building. Thresholds: **≤ 30,000 → 10 m; > 30,000 → 18 m** (30,000.00 uses 10 m). |
| **ข้อ 3** (MR50 ข้อ 6) | «…ต้องจัดให้มีถนนที่มีผิวการจราจรกว้างไม่น้อยกว่า ๖.๐๐ เมตร ที่ปราศจากสิ่งปกคลุมโดยรอบอาคาร เพื่อให้รถดับเพลิงสามารถเข้าออกได้โดยสะดวก». The road may lie inside statutory no-build road setbacks. Where a road-widening line exists, measure from that line. | A **paved, uncovered ≥ 6 m road around the building.** Geometrically it fits inside the ข้อ 4 6 m band. **Consequence:** about 6 m × building perimeter of paving that is *not permeable*, which competes with the 50 % permeable requirement. The tool computes both. |
| **ข้อ 4** (MR50 ข้อ 7) | «ส่วนที่เป็นขอบเขตนอกสุดของอาคารสูงหรืออาคารขนาดใหญ่พิเศษ ไม่ว่าจะอยู่ในระดับเหนือพื้นดินหรือต่ำกว่าระดับพื้นดินต้องห่างจากเขตที่ดินของผู้อื่นหรือถนนสาธารณะไม่น้อยกว่า ๖.๐๐ เมตร ทั้งนี้ ไม่รวมถึงส่วนที่เป็นฐานรากของอาคาร» | **6 m band on every edge, basements included.** Now VERIFIED-primary. |
| **ข้อ 5** (MR50 ข้อ 7) | FAR of all buildings on the plot ≤ **10 : 1** | Binding only where zoning FAR > 10 (not ย.10). |
| **ข้อ 6** (MR50 ข้อ 7) | Open space: residential ≥ **30 % of the plot**; commercial, factory, public and other non-residential ≥ **10 %**, but **30 % if any residential use is included** | Confirms C1 for high-rise. |
| ข้อ 7–8 | Basements: separate ventilation and wastewater systems; **no residential use below ground**; deep basements need lifts and pressurised stairs | Designs put only parking or plant below ground. |

**Correction to §3/§4:** rows G6, C3 (MR33 part), C6 and C7 are now **VERIFIED-primary**. C6 becomes a three-part route test. C7: "ring" is the statutory wording ("โดยรอบอาคาร"), so it **must surround the building**, and the surface must be paved.

### 12.2 MR55 ข้อ 41: where each band is measured from (VERIFIED-primary, Krisdika text)

> (๑) ถ้าถนนสาธารณะนั้นมีความกว้างน้อยกว่า ๑๐ เมตร ให้ร่นแนวอาคารห่างจาก**กึ่งกลางถนนสาธารณะ**อย่างน้อย ๖ เมตร
> (๒) ถ้าถนนสาธารณะนั้นมีความกว้างตั้งแต่ ๑๐ เมตรขึ้นไป แต่ไม่เกิน ๒๐ เมตร ให้ร่นแนวอาคารห่างจาก**เขตถนนสาธารณะ**อย่างน้อย ๑ ใน ๑๐ ของความกว้างของถนนสาธารณะ
> (๓) ถ้าถนนสาธารณะนั้นมีความกว้างเกิน ๒๐ เมตรขึ้นไป ให้ร่นแนวอาคารห่างจาก**เขตถนนสาธารณะ**อย่างน้อย ๒ เมตร

| Band | Measured from | Geometry (plot edge = ROW edge) |
|---|---|---|
| W < 10 m | road **centreline** | 6 m from the centreline = (6 − W/2) m from the plot edge |
| 10 ≤ W ≤ 20 m | road **boundary** | W/10 from the plot edge |
| W > 20 m | road **boundary** | 2 m from the plot edge |

This matches the encoding already in the spec. The band boundaries are exact: **10.00 m falls in band 2 and 20.00 m in band 2**; 20.01 m falls in band 3.

### 12.3 Soi 22 road width: not independently verified

- The only source is BMA ROAD_BMA layer 0: a **single record for the whole soi** (Sukhumvit → Rama IV, 1,578 m) with ROAD_WIDTH 11.0, SURFACE 7.5, footpaths 1.5 + 2.0. A single record cannot show whether the width varies along the soi.
- The soi is not in the plan's road lists (we checked lists 11–14). The government dataset (data.go.th dpw002) was unreachable.
- **Decision D22:** an indicative GIS width becomes the interval **[v − 1.5, v + 1.5] m**. For Soi 22 that is [9.5, 12.5]. As a result, the MR33 access test (≥ 10 m) is **UNRESOLVED**, the 2:1 plane uses 9.5 m, and the road setback uses its worst case across both bands. The user can enter a surveyed width to resolve these.
- **Access route:** BMA records ROAD_START = Sukhumvit (ROW 31.0 m, listed ≥ 30 m), so the qualifying connector exists **about 80 m north** of the plot. Continuity at ≥ 10 m over that stretch depends on the same unverified Soi 22 width, so it is UNRESOLVED as well.
