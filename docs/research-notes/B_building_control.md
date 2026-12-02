# B. Building-control rules shaping the envelope: Bangkok condominium, Sukhumvit area

Research date: 2 December 2026. This is research only and not legal advice. Check the current Gazette text, and the district office (สำนักงานเขต) or the BMA Department of Public Works (สำนักการโยธา), before relying on any of it.

## 0. How to read this file

**Confidence tags**
- **[VERIFIED-primary]**: I read the wording in a Royal Gazette facsimile, a Krisdika (Office of the Council of State) consolidated text, or an official edition from the issuing body. Some of these I could only get through mirrors; each case is noted. `ratchakitcha.soc.go.th` returned HTTP 403 to every fetch, so Gazette page URLs are given as citations and I did not fetch them myself.
- **[SECONDARY-only]**: the wording comes only from a consolidated compilation, mainly the Association of Siamese Architects (ASA) "กฎหมายอาคาร" PDFs, which reproduce Gazette text with amendment footnotes. Where two independent compilations agree, I say so.
- **[UNVERIFIED]**: practice, inference, or memory that I could not tie to a primary text. Do not hard-code these without confirmation.

**Thai text.** The text layer of the ASA and yotathai PDFs drops some glyphs, for example ที่→ที, ตั้ง→ตัง, น้ำ→นํา. In the quotes below I restored standard spelling and changed no words. The Gazette prints Thai numerals; I use Arabic numerals as the consolidated texts do.

**Hierarchy in Bangkok (BCA ss. 9–10)** [VERIFIED-primary]. These are Building Control Act B.E. 2522 ss. 9 and 10, as amended by Act No. 2 B.E. 2535, read in the Krisdika consolidated text (mirror: https://www.si.mahidol.ac.th/Th/research-academics/research/division_3/biosafety/doc/law/63%20พระราชบัญญัติควบคุมอาคาร%20พ.ศ.2522.pdf).
- s. 9 para 1: «ในกรณีที่ได้มีการออกกฎกระทรวงกำหนดเรื่องใดตามมาตรา 8 แล้ว ให้ราชการส่วนท้องถิ่นถือปฏิบัติตามกฎกระทรวงนั้น เว้นแต่เป็นกรณีตามมาตรา 10» (once a ministerial regulation covers a matter, the local authority must follow it, except as s. 10 allows).
- s. 10: «(1) เป็นการออกข้อบัญญัติท้องถิ่นกำหนดรายละเอียดในเรื่องนั้นเพิ่มเติมจากที่กำหนดไว้ในกฎกระทรวงโดยไม่ขัดหรือแย้งกับกฎกระทรวงดังกล่าว (2) เป็นการออกข้อบัญญัติท้องถิ่นกำหนดเรื่องนั้นขัดหรือแย้งกับกฎกระทรวงดังกล่าวเนื่องจากมีความจำเป็นหรือมีเหตุผลพิเศษเฉพาะท้องถิ่น» (an ordinance may (1) add detail without conflicting, or (2) conflict only with Building Control Committee approval and Minister's approval).
- The Bangkok Building Control Ordinance 2544 was enacted under ss. 9 and 10(1). Its stated reason is to add Bangkok-specific detail to the ministerial regulations.
- **How to implement:** run the MR rules and the BMA rules in parallel and take the more restrictive result for each parameter. That is how BMA permit checking works in practice [UNVERIFIED as a formal rule, but it follows from s. 10(1): additions that don't conflict].

**Which regime applies to a condominium**

| Building | Regimes to apply |
|---|---|
| Any building | MR55 (as amended) + BMA Ordinance 2544 |
| High-rise building (อาคารสูง), height ≥ 23 m | additionally MR33 |
| Extra-large building (อาคารขนาดใหญ่พิเศษ), floor area ≥ 10,000 m² in one building, even if < 23 m | additionally MR33 |
| Large building (อาคารขนาดใหญ่) | additionally the large-building parking rule (MR7 / BMA ข้อ 84(16)) |

Large building means: total floor area > 2,000 m², or height ≥ 15 m with > 1,000 m² (per MR55 ข้อ 1, which also counts any single floor > 2,000 m²; BMA ข้อ 5(101)).

---

## 1. Ministerial Regulation No. 55 (B.E. 2543) under the Building Control Act B.E. 2522

**Sources**
- Royal Gazette เล่ม 117 ตอนที่ 75 ก หน้า 16, 7 สิงหาคม 2543. Gazette URL pattern, not retrievable (403): https://ratchakitcha.soc.go.th/DATA/PDF/2543/A/075/16.PDF
- Krisdika original-text PDF (watermarked "สำนักงานคณะกรรมการกฤษฎีกา", mirrored by yotathai): https://data.yotathai.org/legacy/uploads/2/8/0/3/28039899/%E0%B8%81%E0%B8%8E%E0%B8%81%E0%B8%A3%E0%B8%B0%E0%B8%97%E0%B8%A3%E0%B8%A7%E0%B8%87%E0%B8%89%E0%B8%9A%E0%B8%B1%E0%B8%9A%E0%B8%97%E0%B8%B5%E0%B9%88_55.pdf
- Consolidated through MR68 (B.E. 2563), ASA: https://download.asa.or.th/03media/04law/cba/mr/mr43-55-upd68.pdf
- Amendments: MR58 (2546; RG 120/13ก, 13 Feb 2546), MR61 (2550; RG 124/17ก, 26 Mar 2550; replaced ข้อ 48), MR66 (2559; RG 133/72ก, 19 Aug 2559), MR68 (2563; RG 137/98ก, 3 Dec 2563).
- Watch out: the LawPlayer and pythainlp copy of MR55 is stale. It is missing MR61 and MR68.

### 1a. Setbacks from public roads: MR55 ข้อ 41 [VERIFIED-primary; unchanged by later amendments]

> ข้อ 41 อาคารที่ก่อสร้างหรือดัดแปลงใกล้ถนนสาธารณะที่มีความกว้างน้อยกว่า 6 เมตร ให้ร่นแนวอาคารห่างจากกึ่งกลางถนนสาธารณะอย่างน้อย 3 เมตร
> อาคารที่สูงเกินสองชั้นหรือเกิน 8 เมตร ห้องแถว ตึกแถว บ้านแถว อาคารพาณิชย์ โรงงาน อาคารสาธารณะ ป้ายหรือสิ่งที่สร้างขึ้นสำหรับติดหรือตั้งป้าย หรือคลังสินค้า ที่ก่อสร้างหรือดัดแปลงใกล้ถนนสาธารณะ
> (1) ถ้าถนนสาธารณะนั้นมีความกว้างน้อยกว่า 10 เมตร ให้ร่นแนวอาคารห่างจากกึ่งกลางถนนสาธารณะอย่างน้อย 6 เมตร
> (2) ถ้าถนนสาธารณะนั้นมีความกว้างตั้งแต่ 10 เมตรขึ้นไป แต่ไม่เกิน 20 เมตร ให้ร่นแนวอาคารห่างจากเขตถนนสาธารณะอย่างน้อย 1 ใน 10 ของความกว้างของถนนสาธารณะ
> (3) ถ้าถนนสาธารณะนั้นมีความกว้างเกิน 20 เมตรขึ้นไป ให้ร่นแนวอาคารห่างจากเขตถนนสาธารณะอย่างน้อย 2 เมตร

**English**
- Paragraph 1 (all buildings): on a public road narrower than 6 m, set the building line back at least 3 m from the road **centreline**.
- Paragraph 2 applies to buildings taller than 2 storeys or 8 m, and to row houses, shophouses, townhouses, commercial buildings, factories, public buildings, signs and warehouses. For these:
  - road < 10 m wide: at least **6 m from the road centreline**;
  - road 10–20 m wide: at least **1/10 of the road width from the road boundary** (เขตถนน);
  - road > 20 m wide: at least **2 m from the road boundary**.

**Corrections to the brief**
- The "6–10 m: 1/10" band in the brief is wrong. For a condominium, which is always over 2 storeys / 8 m, any road under 10 m means 6 m from the centreline.
- The 1/10 rule applies only to roads 10–20 m wide.
- There is no "not less than 2 m" minimum inside the 1/10 band. Roads over 20 m have a flat 2 m.
- Condominiums are covered because of their height, not by name.

**What "building line" means.** MR68 (2563) added the definition «“แนวอาคาร” หมายความว่า แนวผนัง เสา หรือบันไดที่อยู่ด้านนอกสุดของอาคาร ยกเว้น บันไดหนีไฟภายนอกอาคารที่มีลักษณะโปร่ง»: the outermost wall, column or stair line, excluding open external fire stairs [SECONDARY-only, ASA consolidated].

**How to implement**
- If road width W < 10 m (and the building is > 2 storeys / > 8 m): offset the road centreline by 6 m. The distance from the plot's road boundary is then 6 − W/2.
- If 10 ≤ W ≤ 20 m: offset the road boundary by W/10.
- If W > 20 m: offset the road boundary by 2 m.
- Apply this to every public-road frontage and clip the buildable polygon.
- Take W from the public right-of-way width (เขตทาง) on the survey, not the carriageway width. See the BMA definition in §4.

**Ambiguities**
- Variable-width roads: there is no rule on where to measure W. Conservatively use the minimum width along the plot frontage [UNVERIFIED].
- Planned road-widening lines (แนวขยายถนน): neither MR55 nor the BMA ordinance addresses them here. MR33 ข้อ 3 para 3 does reference them for the 6 m fire road.
- Projections inside the setback: the BMA ordinance (ข้อ 50) bans any part of the building, except a fence ≤ 2 m. MR55 ข้อ 43 requires canopies along roads to be ≥ 3.25 m above the footpath.

### 1a′. Setbacks from canals and water bodies: MR55 ข้อ 42 [VERIFIED-primary]

> ข้อ 42 อาคารที่ก่อสร้างหรือดัดแปลงใกล้แหล่งน้ำสาธารณะ เช่น แม่น้ำ คู คลอง ลำราง หรือลำกระโดง ถ้าแหล่งน้ำสาธารณะนั้นมีความกว้างน้อยกว่า 10 เมตร ต้องร่นแนวอาคารให้ห่างจากเขตแหล่งน้ำสาธารณะนั้นไม่น้อยกว่า 3 เมตร แต่ถ้าแหล่งน้ำสาธารณะนั้นมีความกว้างตั้งแต่ 10 เมตรขึ้นไป ต้องร่นแนวอาคารให้ห่างจากเขตแหล่งน้ำสาธารณะนั้นไม่น้อยกว่า 6 เมตร
> สำหรับอาคารที่ก่อสร้างหรือดัดแปลงใกล้แหล่งน้ำสาธารณะขนาดใหญ่ เช่น บึง ทะเลสาบ หรือทะเล ต้องร่นแนวอาคารให้ห่างจากเขตแหล่งน้ำสาธารณะนั้นไม่น้อยกว่า 12 เมตร
> ทั้งนี้ เว้นแต่ สะพาน เขื่อน รั้ว ท่อระบายน้ำ ท่าเรือ ป้าย อู่เรือ คานเรือ หรือที่ว่างที่ใช้เป็นที่จอดรถไม่ต้องร่นแนวอาคาร

**English**
- Public waterway (river, ditch, canal/khlong, channel) < 10 m wide: at least 3 m from the waterway boundary.
- Waterway ≥ 10 m wide: at least 6 m.
- Large water bodies (swamp, lake, sea): at least 12 m.
- Exempt: bridges, dams/embankments, fences, drains, piers, signs, docks, slipways, and open parking.

**Bangkok.** The BMA Ordinance 2544 has **no** canal setback clause. I searched the full text for คลอง and แหล่งน้ำ and found only the definition of แหล่งรองรับน้ำทิ้ง. So MR55 ข้อ 42 governs canals [VERIFIED-primary, by absence].

**How to implement:** offset the canal right-of-way boundary (เขตคลอง), not the water's edge, by 3, 6 or 12 m and clip. Open surface parking may sit inside the setback.

**Ambiguity:** the "width" of a khlong can mean the เขตคลอง (cadastral width) or the water surface. Use the cadastral reservation [UNVERIFIED].

### 1b. Height relative to road width (the "2:1" rule): MR55 ข้อ 44–46 [VERIFIED-primary; ข้อ 44 para 3 is SECONDARY-only]

> ข้อ 44 ความสูงของอาคารไม่ว่าจากจุดหนึ่งจุดใด ต้องไม่เกินสองเท่าของระยะราบ วัดจากจุดนั้นไปตั้งฉากกับแนวเขตด้านตรงข้ามของถนนสาธารณะที่อยู่ใกล้อาคารนั้นที่สุด
> ความสูงของอาคารให้วัดแนวดิ่งจากระดับถนนหรือระดับพื้นดินที่ก่อสร้างขึ้นไปถึงส่วนของอาคารที่สูงที่สุด สำหรับอาคารทรงจั่วหรือปั้นหยาให้วัดถึงยอดผนังของชั้นสูงสุด
> [วรรคสาม, added by MR68 (2563)] ในกรณีที่อาคารนั้นมีสิ่งที่สร้างขึ้นอย่างอื่นเป็นอาคารตามกฎหมายว่าด้วยการควบคุมอาคารตั้งอยู่บนหลังคา ดาดฟ้า หรือส่วนหนึ่งส่วนใดของอาคารด้วย ไม่ต้องนำความสูงของสิ่งที่สร้างขึ้นอย่างอื่นนั้น มาคิดรวมเป็นความสูงของอาคาร

**English**
- At **any point**, building height must not exceed **2 × the horizontal distance** from that point, measured **perpendicular** to the **far (opposite) boundary of the nearest public road**.
- Height is measured vertically from road level or the construction ground level up to the highest part of the building. For gable or hip roofs, measure to the top of the wall of the highest storey.
- Paragraph 3 (MR68): other structures standing on the roof or deck are not added to the building's height. These are things that are themselves "buildings" under the Act, such as tanks, towers and sign structures (cf. ข้อ 51).

> ข้อ 45 อาคารหลังเดียวกันซึ่งมีถนนสาธารณะสองสายขนาดไม่เท่ากันขนาบอยู่เมื่อระยะระหว่างถนนสาธารณะสองสายนั้นไม่เกิน 60 เมตร และส่วนกว้างของอาคารตามแนวถนนสาธารณะที่กว้างกว่าไม่เกิน 60 เมตร ความสูงของอาคาร ณ จุดใดต้องไม่เกินสองเท่าของระยะราบที่ใกล้ที่สุดจากจุดนั้นไปตั้งฉากกับแนวเขตถนนสาธารณะด้านตรงข้ามของสายที่กว้างกว่า
> ข้อ 46 อาคารหลังเดียวกันซึ่งอยู่ที่มุมถนนสาธารณะสองสายขนาดไม่เท่ากัน ความสูงของอาคาร ณ จุดใดต้องไม่เกินสองเท่าของระยะราบที่ใกล้ที่สุด จากจุดนั้นไปตั้งฉากกับแนวเขตถนนสาธารณะด้านตรงข้ามของสายที่กว้างกว่า และความยาวของอาคารตามแนวถนนสาธารณะที่แคบกว่าต้องไม่เกิน 60 เมตร (…ห้องแถวหรือตึกแถว…ไม่เกิน 15 เมตร)

**English**
- ข้อ 45, plot between two parallel roads of unequal width: the wider road may govern when both conditions hold:
  - the roads are ≤ 60 m apart; and
  - the building's width along the wider road is ≤ 60 m.
- ข้อ 46, corner plot on two unequal roads: the wider road governs, but the building's length along the narrower road must be ≤ 60 m (15 m for shophouses).

**Scope.** These clauses apply to **all buildings**. Unlike ข้อ 41, there is no size or use filter.

**BMA version (Ordinance 2544 ข้อ 49)** [VERIFIED-primary, two concordant copies; see §4]:

> ความสูงของอาคารไม่ว่าจากจุดหนึ่งจุดใด ต้องไม่เกิน 2 เท่าของระยะราบ วัดจากจุดนั้นไปตั้งฉากกับแนวถนนด้านตรงข้ามของถนนสาธารณะที่อยู่ใกล้อาคารนั้นที่สุด
> กรณีอาคารตั้งอยู่ริมหรือห่างไม่เกิน 100 เมตร จากถนนสาธารณะที่กว้างไม่น้อยกว่า 80 เมตร และมีทางเข้าออกจากอาคารสู่ทางสาธารณะนั้นกว้างไม่น้อยกว่า 12 เมตร ให้คิดความสูงของอาคารจากความกว้างของถนนสาธารณะที่กว้างที่สุดเป็นเกณฑ์

The BMA text says "แนวถนน" (defined in ข้อ 5(44) as «เขตถนนและทางเดินที่กำหนดไว้ให้เป็นทางสาธารณะ»). It adds that if the building is on, or within 100 m of, a public road ≥ 80 m wide, with an access ≥ 12 m wide to it, height may be computed from the widest road.

**How to implement**
- Model the envelope as an inclined plane rising at slope 2:1 from the **opposite** boundary line of the governing road. The allowed height at point p is `H_max(p) = 2 · d⊥(p, L_opp)`.
- Height datum is road level, or the ground level of the site where the ordinance allows.
- Combine with the ข้อ 41 setback. Example: for a 6 m soi, the face of the building at 6 m from the centreline is 9 m from the opposite boundary, so H ≤ 18 m there. Each extra metre of step-back adds 2 m of height.
- Use a TIN or plane per frontage segment. For several roads, apply ข้อ 45/46 logic. Otherwise use the "nearest public road" from each point, which can switch roads across the plot. The BMA ข้อ 49 para 2 override applies for roads ≥ 80 m (rare).

**Ambiguities to flag in the UI**
1. **Curved or non-straight roads.** "ตั้งฉากกับแนวเขตด้านตรงข้าม" assumes a line. For a curved or kinked far boundary, use the shortest (perpendicular-foot) distance to the far boundary polyline, which is the conservative choice. The text gives no method [UNVERIFIED].
2. **Variable road width.** Use the actual far boundary geometry in front of each point, not an average.
3. **"Nearest" road.** MR55 measures from the building ("ใกล้อาคารนั้นที่สุด"). Per point vs. per building is not specified. Practice appears to treat the governing road as the one the building fronts [UNVERIFIED].
4. **Private roads (ทางส่วนบุคคล).** These are not public roads. A plot reached only by a private soi raises separate access questions; see MR33 ข้อ 2.
5. **Which parts count in the height.** Measure to the highest part (MR55 ข้อ 44). MR68 excludes separate rooftop "structures" that are buildings in their own right. Whether parapets, lift overruns and mechanical rooms count is not settled in text. Conservatively count anything that is part of the building [UNVERIFIED].
6. **Datum.** Use road level (ระดับถนน) where the site is lower or higher. The BMA ordinance (ข้อ 5(7)) defines building height from road level.

### 1c. Side and rear distances to plot boundaries: MR55 ข้อ 50 (buildings < 23 m) [VERIFIED-primary]

> ข้อ 50 ผนังของอาคารที่มีหน้าต่าง ประตู ช่องระบายอากาศหรือช่องแสง หรือระเบียงของอาคารต้องมีระยะห่างจากแนวเขตที่ดิน ดังนี้
> (1) อาคารที่มีความสูงไม่เกิน 9 เมตร ผนังหรือระเบียงต้องอยู่ห่างเขตที่ดินไม่น้อยกว่า 2 เมตร
> (2) อาคารที่มีความสูงเกิน 9 เมตร แต่ไม่ถึง 23 เมตร ผนังหรือระเบียงต้องอยู่ห่างเขตที่ดินไม่น้อยกว่า 3 เมตร
> ผนังของอาคารที่อยู่ห่างเขตที่ดินน้อยกว่าตามที่กำหนดไว้ใน (1) หรือ (2) ต้องอยู่ห่างจากเขตที่ดินไม่น้อยกว่า 50 เซนติเมตร เว้นแต่จะก่อสร้างชิดเขตที่ดินและอาคารดังกล่าวจะก่อสร้างได้สูงไม่เกิน 15 เมตร ผนังของอาคารที่อยู่ชิดเขตที่ดินหรือห่างจากเขตที่ดินน้อยกว่าที่ระบุไว้ใน (1) หรือ (2) ต้องก่อสร้างเป็นผนังทึบ และดาดฟ้าของอาคารด้านนั้นให้ทำผนังทึบสูงจากดาดฟ้าไม่น้อยกว่า 1.80 เมตร ในกรณีก่อสร้างชิดเขตที่ดินต้องได้รับความยินยอมเป็นหนังสือจากเจ้าของที่ดินข้างเคียงด้านนั้นด้วย

**English**
- A wall with windows, doors, vents or light openings, or a balcony, must be at least **2 m** from the boundary if the building is ≤ 9 m high, and at least **3 m** if it is > 9 m and < 23 m.
- A wall closer than that must be a **solid wall**, at least **0.50 m** from the boundary.
- A wall built right on the boundary is allowed only if the building is ≤ 15 m high **and** the neighbour consents in writing.
- On that side the roof deck needs a solid parapet ≥ 1.80 m.

**Solid wall.** MR68 added «“ผนังทึบ” หมายความว่า ผนังที่ไม่มีหน้าต่าง ประตู ช่องระบายอากาศ หรือช่องแสง และให้หมายความรวมถึงผนังที่ก่อด้วยบล็อกแก้วหนาไม่น้อยกว่า 9 เซนติเมตร โดยบล็อกแก้วต้องอยู่สูงกว่าระดับพื้นของห้องไม่น้อยกว่า 1.80 เมตร ทั้งนี้ ผนังที่ก่อด้วยบล็อกแก้วต้องมีพื้นที่รวมกันไม่เกินร้อยละสิบของพื้นที่ผนังแต่ละชั้นในด้านนั้น ๆ» [SECONDARY-only]. In English: a wall with no window, door, vent or light opening; glass block ≥ 9 cm thick is allowed if it is ≥ 1.80 m above floor level and ≤ 10% of the wall area per storey on that side.

**Buildings ≥ 23 m.** ข้อ 50 does not cover them. MR33 ข้อ 4 governs instead: 6 m to all boundaries and public roads (§2).

**Brief correction.** The brief's "≥ 9 m: 3 m" is close. The exact bands are "> 9 m and < 23 m: 3 m" and "≤ 9 m: 2 m".

**Between buildings on the same plot (MR55 ข้อ 48, replaced by MR61 (2550))** [VERIFIED wording in two concordant compilations, yotathai and ASA; SECONDARY-only]

Opening/balcony wall facing an opening/balcony wall:

| This building | Other building | Minimum distance |
|---|---|---|
| ≤ 9 m | ≤ 9 m | 4 m |
| ≤ 9 m | 9–23 m | 5 m |
| 9–23 m | 9–23 m | 6 m |

Solid wall facing an opening/balcony wall:

| Solid-wall building | Opening-wall building | Minimum distance |
|---|---|---|
| ≤ 15 m | ≤ 9 m | 2 m |
| ≤ 15 m | 9–23 m | 3 m |
| 15–23 m | ≤ 9 m | 2.50 m |
| 15–23 m | 9–23 m | 3.50 m |

Solid wall facing solid wall, both 15–23 m: 1 m.

**BMA overlay**
- ข้อ 54: openings, doors, windows, vents or balcony edges **for storeys 1–2, or ≤ 9 m: ≥ 2 m** from private land; **for storey 3 and above, or > 9 m: ≥ 3 m**. This is per storey, so it is stricter at the top of a 9 m building.
- ข้อ 55: **open space all round the building** of ≥ 1 m (H ≤ 15 m; houses ≤ 300 m² exempt) or **≥ 2 m (H > 15 m)**. It cannot be shared with another building's space, except that of a high-rise or extra-large building.
- Result: in Bangkok, even a solid wall of a building over 15 m must be **≥ 2 m** from the boundary, not 0.5 m [VERIFIED-primary; see §4 for how the two rules combine].

**How to implement**
- Classify each façade segment as opening or solid.
- Inset the boundary by: 2 m for openings when H ≤ 9 m; 3 m for openings when 9 < H < 23 m; 6 m for everything when H ≥ 23 m or floor area ≥ 10,000 m² (MR33); and the BMA all-round minimum of 1 m (H ≤ 15 m) or 2 m (H > 15 m).
- Use the most restrictive.
- Flag any balcony edge inside the opening setback.

### 1d. Open space: MR55 ข้อ 33 [VERIFIED-primary]

> ข้อ 33 อาคารแต่ละหลังหรือหน่วยต้องมีที่ว่างตามที่กำหนดดังต่อไปนี้
> (1) อาคารอยู่อาศัย และอาคารอยู่อาศัยรวม ต้องมีที่ว่างไม่น้อยกว่า 30 ใน 100 ส่วนของพื้นที่ชั้นใดชั้นหนึ่งที่มากที่สุดของอาคาร
> (2) ห้องแถว ตึกแถว อาคารพาณิชย์ โรงงาน อาคารสาธารณะ และอาคารอื่นซึ่งไม่ได้ใช้เป็นที่อยู่อาศัย ต้องมีที่ว่างไม่น้อยกว่า 10 ใน 100 ส่วน ของพื้นที่ชั้นใดชั้นหนึ่งที่มากที่สุดของอาคาร แต่ถ้าอาคารดังกล่าวใช้เป็นที่อยู่อาศัยด้วยต้องมีที่ว่างตาม (1)

**English:** residential and multi-family residential buildings need open space of at least **30% of the largest floor plate**. Other uses need 10%, but 30% if any residential use is included. Note that this is measured against the **largest storey area**, not the plot.

**Other open-space rules for comparison**
- **MR33 ข้อ 6** (high-rise or extra-large): «อาคารที่อยู่อาศัยต้องมีที่ว่างไม่น้อยกว่าร้อยละ 30 ของพื้นที่ดินที่ใช้เป็นที่ตั้งอาคาร». This is 30% of the **plot area**; 10% for non-residential, 30% if mixed with residential [SECONDARY-only].
- **BMA ข้อ 52(1)**: «อาคารอยู่อาศัย ต้องมีที่ว่างไม่น้อยกว่า 30 ใน 100 ส่วนของพื้นที่ที่ดิน». This is 30% of **land area** for residential buildings, 10% for others, 30% if residential use is mixed in [VERIFIED-primary].

**Definition of ที่ว่าง (open space)** [VERIFIED-primary; MR55 ข้อ 1, same in BMA ข้อ 5(36) and MR33 as amended by MR50]

> “ที่ว่าง” หมายความว่า พื้นที่อันปราศจากหลังคาหรือสิ่งก่อสร้างปกคลุม ซึ่งพื้นที่ดังกล่าวอาจจะจัดให้เป็นบ่อน้ำ สระว่ายน้ำ บ่อพักน้ำเสีย ที่พักมูลฝอย ที่พักรวมมูลฝอย หรือที่จอดรถ ที่อยู่ภายนอกอาคารก็ได้ และให้หมายความรวมถึงพื้นที่ของสิ่งก่อสร้าง หรืออาคารที่สูงจากระดับพื้นดินไม่เกิน 1.20 เมตร และไม่มีหลังคาหรือสิ่งก่อสร้างปกคลุมเหนือระดับนั้น

In English: area free of roof or structure overhead. It may be a pond, pool, sump, refuse point or outdoor parking. It includes structures ≤ 1.20 m above ground with nothing over them (for example a podium deck ≤ 1.2 m high).

**Interaction with the zoning OSR**
- The 2556 Bangkok Comprehensive Plan defines «“อัตราส่วนของที่ว่างต่อพื้นที่อาคารรวม” หมายความว่า อัตราส่วนของที่ว่างอันปราศจากสิ่งปกคลุมของพื้นที่ดินที่ใช้เป็นที่ตั้งอาคารต่อพื้นที่อาคารรวมทุกชั้นของอาคารทุกหลัง» [VERIFIED-primary; RG 130/41ก p. 2]. That is uncovered open land as a share of **total floor area**.
- So there are three independent minimums:
  - zoning: OSR × total floor area;
  - BCA/BMA: 30% × plot (BMA ข้อ 52, MR33 ข้อ 6);
  - MR55: 30% × largest floor plate.
- The open space provided must satisfy the **largest** of the three. All three use "uncovered" open space.
- Whether the zoning OSR uses exactly the building-control definition of ที่ว่าง, including the ≤ 1.20 m structures, is not stated in the plan [UNVERIFIED]. Some plan zones also require part of the open space to be permeable and planted; see the zoning research.

**How to implement:** compute the open area as the plot polygon minus every covered footprint (roofs, overhangs, any structure above 1.20 m). Then check `open ≥ max(0.30·A_plot, 0.30·max_floor_plate, OSR·GFA)`.

### 1e. Definitions in MR55 ข้อ 1 relevant to geometry [VERIFIED-primary]

- **อาคารขนาดใหญ่** (large building): «อาคารที่มีพื้นที่รวมกันทุกชั้นหรือชั้นหนึ่งชั้นใดในหลังเดียวกันเกิน 2,000 ตารางเมตร หรืออาคารที่มีความสูงตั้งแต่ 15.00 เมตรขึ้นไป และมีพื้นที่รวมกันทุกชั้นหรือชั้นหนึ่งชั้นใดในหลังเดียวกันเกิน 1,000 ตารางเมตร แต่ไม่เกิน 2,000 ตารางเมตร การวัดความสูงของอาคารให้วัดจากระดับพื้นดินที่ก่อสร้างถึงพื้นดาดฟ้า สำหรับอาคารทรงจั่วหรือปั้นหยาให้วัดจากระดับพื้นดินที่ก่อสร้างถึงยอดผนังของชั้นสูงสุด».
- **Two different height measures exist.**
  - For classification (large building, high-rise): ground level → **roof-deck floor** (พื้นดาดฟ้า), or → top of wall for pitched roofs.
  - For the 2:1 rule (ข้อ 44): road or ground level → **highest part** of the building.
  - Implement both.
- **พื้น** (floor): «พื้นที่ของอาคารที่บุคคลเข้าอยู่หรือเข้าใช้สอยได้ภายในขอบเขตของคานหรือตงที่รับพื้น หรือภายในพื้นนั้น หรือภายในขอบเขตของผนังอาคารรวมทั้งเฉลียงหรือระเบียงด้วย». Floor area includes verandas and balconies.
- **อาคารอยู่อาศัยรวม** (multi-family residential): «อาคารหรือส่วนใดส่วนหนึ่งของอาคารที่ใช้เป็นที่อยู่อาศัยสำหรับหลายครอบครัว โดยแบ่งออกเป็นหน่วยแยกจากกันสำหรับแต่ละครอบครัว». A condominium falls in this class for building-control purposes.
- **อาคารพาณิชย์** (commercial building) also includes «อาคารอื่นใดที่ก่อสร้างห่างจากถนนหรือทางสาธารณะไม่เกิน 20 เมตร ซึ่งอาจใช้เป็นอาคารเพื่อประโยชน์ในการพาณิชยกรรมได้». In English, any building within 20 m of a road that *could* be used commercially. This can pull the ground-floor podium into the "commercial" open-space and setback classes [VERIFIED-primary; how authorities apply it to condominiums is UNVERIFIED].

**Concept-design checks from MR55** [VERIFIED-primary]
- ข้อ 19: each unit in a multi-family residential building ≥ **20 m²**.
- ข้อ 20: bedroom ≥ 8 m² with a narrow side ≥ 2.50 m.
- ข้อ 21: corridor ≥ **1.50 m** in multi-family residential buildings.
- ข้อ 22: floor-to-floor ≥ **2.60 m** for living rooms and corridors in residential use, 3.00 m for offices, 2.20 m for balconies. A mezzanine is allowed only where the floor-to-floor height is ≥ 5 m, and its area must be ≤ 40% of the room.
- ข้อ 24: stair width 1.20 m, or 1.50 m if the floor area above exceeds 300 m².
- ข้อ 25: a stair within ≤ 40 m of the farthest point on the floor.

**Rooftop "structures" (MR55 ข้อ 51, added by MR68)** [SECONDARY-only]. Tanks ≥ 100 m³ and ≥ 10 m high, telecom masts ≥ 10 m and ≥ 40 kg, and other structures ≥ 10 m tall must be at least `clamp(H/8, 3 m, 6 m)` from every boundary. On a roof, H is measured from the roof or deck level. This matters for rooftop masts and water tanks.

---

## 2. Ministerial Regulation No. 33 (B.E. 2535), high-rise and extra-large buildings, as amended

**Sources**
- Consolidated text through MR69 (2564), ASA: https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf
- Original: RG เล่ม 109 ตอนที่ 11, 17 Feb 2535.
- Amended by MR42 (2537), MR50 (2540; RG 114/67ก, 11 Nov 2540; rewrote ข้อ 2–8 and the definitions) and MR69 (2564; RG 138/38ก, 4 Jun 2564; in force after 180 days).
- Tag: [SECONDARY-only] unless noted. I could not reach Krisdika or the Gazette for MR50. The thresholds are consistent with the BCA definitions, which I did verify.

### 2a. Definitions [definitions VERIFIED-primary via BCA s. 4 (Krisdika); MR33 text SECONDARY-only]

- **อาคารสูง** (high-rise): «อาคารที่บุคคลอาจเข้าอยู่หรือเข้าใช้สอยได้โดยมีความสูงตั้งแต่ 23.00 เมตรขึ้นไป การวัดความสูงของอาคารให้วัดจากระดับพื้นดินที่ก่อสร้างถึงพื้นดาดฟ้า สำหรับอาคารทรงจั่วหรือปั้นหยาให้วัดจากระดับพื้นดินที่ก่อสร้างถึงยอดผนังของชั้นสูงสุด». The BCA s. 4 wording (added by BCA No. 3, 2543) is the same. Height runs to the **roof-deck slab**, not the parapet.
- **อาคารขนาดใหญ่พิเศษ** (extra-large building):
  - MR33: «…โดยมีพื้นที่รวมกันทุกชั้นหรือชั้นหนึ่งชั้นใดในหลังเดียวกันตั้งแต่ 10,000 ตารางเมตรขึ้นไป»;
  - BCA s. 4: «…โดยมีพื้นที่รวมกันทุกชั้นในหลังเดียวกันตั้งแต่หนึ่งหมื่นตารางเมตรขึ้นไป».
  - So the threshold is **≥ 10,000 m²** per building. The 30,000 m² figure in the brief is a separate road-width threshold, explained below.
- **พื้นที่อาคาร** (building floor area; MR50 version): «พื้นที่ของพื้นของอาคารแต่ละชั้นที่บุคคลเข้าอยู่หรือเข้าใช้สอยได้ภายในขอบเขตด้านนอกของคานหรือภายในพื้นนั้น หรือภายในขอบเขตด้านนอกของผนังของอาคาร และหมายความรวมถึงเฉลียงหรือระเบียงด้วย แต่ไม่รวมพื้นดาดฟ้าและบันไดนอกหลังคา». In English: area per storey that people occupy or use, measured to the **outer** edge of beams or walls, **including** verandas and balconies, **excluding** the roof deck and stairs outside the roof.
- **พื้นที่ดินที่ใช้เป็นที่ตั้งอาคาร** (site area): the permit plot, which may combine several contiguous title deeds.

### 2b. Road access and frontage: MR33 ข้อ 2 (as replaced by MR50)

> ข้อ 2 ที่ดินที่ใช้เป็นที่ตั้งของอาคารสูงหรืออาคารขนาดใหญ่พิเศษที่มีพื้นที่อาคารรวมกันทุกชั้นไม่เกิน 30,000 ตารางเมตร ต้องมีด้านหนึ่งด้านใดของที่ดินนั้นยาวไม่น้อยกว่า 12.00 เมตร ติดถนนสาธารณะที่มีเขตทางกว้างไม่น้อยกว่า 10.00 เมตร ยาวต่อเนื่องกันโดยตลอดจนไปเชื่อมต่อกับถนนสาธารณะอื่นที่มีเขตทางกว้างไม่น้อยกว่า 10.00 เมตร
> สำหรับที่ดินที่ใช้เป็นที่ตั้งของอาคารสูงหรืออาคารขนาดใหญ่พิเศษที่มีพื้นที่อาคารรวมกันทุกชั้นมากกว่า 30,000 ตารางเมตร ต้องมีด้านหนึ่งด้านใดของที่ดินนั้นยาวไม่น้อยกว่า 12.00 เมตร ติดถนนสาธารณะที่มีเขตทางกว้างไม่น้อยกว่า 18.00 เมตร ยาวต่อเนื่องกันโดยตลอดจนไปเชื่อมต่อกับถนนสาธารณะอื่นที่มีเขตทางกว้างไม่น้อยกว่า 18.00 เมตร
> ที่ดินด้านที่ติดถนนสาธารณะตามวรรคหนึ่งและวรรคสอง ต้องมีความกว้างไม่น้อยกว่า 12.00 เมตร ยาวต่อเนื่องกันโดยตลอดจนถึงบริเวณที่ตั้งของอาคาร และที่ดินนั้นต้องว่างเพื่อสามารถใช้เป็นทางเข้าออกของรถดับเพลิงได้โดยสะดวกด้วย

**English**

| Total floor area | Frontage needed | Road right-of-way (เขตทาง) |
|---|---|---|
| ≤ 30,000 m² | a plot side ≥ 12 m on the public road | ≥ 10 m, continuous until it joins another ≥ 10 m public road |
| > 30,000 m² | a plot side ≥ 12 m on the public road | ≥ 18 m, continuous until it joins another ≥ 18 m public road |

In both cases the land from that frontage to the building must be ≥ 12 m wide all the way and kept clear for fire-truck access.

**Brief correction.** The rule is 12 m of frontage, not "1/4 of the perimeter". The 18 m figure is a **road width** for > 30,000 m², not a frontage length.

**How to implement**
- Hard gate: if the building is ≥ 23 m or ≥ 10,000 m², require one plot edge ≥ 12 m on a public road with right-of-way ≥ 10 m (or ≥ 18 m if total floor area > 30,000 m²).
- The network check, "continuous until it joins another such road", needs road-network data. Flag it as a manual check.
- Also check for a 12 m wide clear corridor polygon from the frontage to the building footprint.

**Pending change [UNVERIFIED status].** In 2568 (2025) DPT was drafting an MR33 amendment touching ข้อ 2 and 3, including how เขตทาง and the traffic surface are defined. The Consumer Council objected (tcc.or.th, 10 Mar 2568; MGR Online, 21 Jun 2568). I found **no Gazette publication** by 2 Dec 2026. Re-check before release.

### 2c. Fire-access road around the building: MR33 ข้อ 3 (MR50)

> ข้อ 3 อาคารสูงหรืออาคารขนาดใหญ่พิเศษต้องจัดให้มีถนนที่มีผิวการจราจรกว้างไม่น้อยกว่า 6.00 เมตร ที่ปราศจากสิ่งปกคลุมโดยรอบอาคาร เพื่อให้รถดับเพลิงสามารถเข้าออกได้โดยสะดวก
> ถนนตามวรรคหนึ่งจะอยู่ในระยะห้ามก่อสร้างอาคารบางชนิดหรือบางประเภทริมถนนหรือทางหลวงตามข้อบัญญัติท้องถิ่นหรือตามกฎหมายที่เกี่ยวข้องก็ได้
> ในกรณีที่มีข้อบัญญัติท้องถิ่นหรือกฎหมายที่เกี่ยวข้องกำหนดแนวสร้างหรือขยายถนนใช้บังคับ ให้เริ่มนับความกว้างของถนนตามวรรคหนึ่งตั้งแต่แนวนั้น

**English**
- A road with a traffic surface ≥ **6.00 m** wide, uncovered, must run **around the building** for fire trucks.
- It may lie inside statutory no-build road setbacks.
- Where a road-building or widening line applies, start measuring the width from that line.

**MR33 ข้อ 29/1 (added by MR69, 2564)**
- A fire-truck stand ≥ **3.00 × 10.00 m**, open and not under a link bridge, nearest the external fire-brigade inlet.
- An ambulance bay ≥ **2.40 × 7.00 m** with clear height ≥ 2.85 m, within ≤ 60 m walking distance of the fire lift or fire-exit discharge.

**MR33 ข้อ 29:** a high-rise needs a roof deck with a clear area of at least **10 × 10 m** for air escape, connected to every fire stair.

**How to implement**
- Build a 6 m wide uncovered ring polygon around the footprint. A ring buffer from 0 to 6 m, or one lying beyond any landscape strip, is the common practice.
- Check the ring stays inside the plot, or inside a no-build road setback, and has no overhead cover.
- Place the 3×10 and 2.4×7 pads.

**Ambiguity.** "โดยรอบอาคาร" (all round): whether a full 360° ring is needed or partial access is acceptable is not explicit. BMA practice requires a continuous loop or turnaround [UNVERIFIED]. The pending amendment above targets this clause.

### 2d. Distance to boundaries and roads for buildings ≥ 23 m or ≥ 10,000 m²: MR33 ข้อ 4 (MR50)

> ข้อ 4 ส่วนที่เป็นขอบเขตนอกสุดของอาคารสูงหรืออาคารขนาดใหญ่พิเศษไม่ว่าจะอยู่ในระดับเหนือพื้นดินหรือต่ำกว่าระดับพื้นดินต้องห่างจากเขตที่ดินของผู้อื่นหรือถนนสาธารณะไม่น้อยกว่า 6.00 เมตร ทั้งนี้ ไม่รวมถึงส่วนที่เป็นฐานรากของอาคาร

**English:** the outermost extent of the building, **above or below ground** (basements included, foundations excluded), must be at least **6.00 m** from other people's land and from public roads.

**How to implement:** inset all plot edges by 6 m for the whole volume, including basement outlines. Combine this with ข้อ 41 (road setback) and ข้อ 44 (2:1) and take the most restrictive.

**Ambiguity.** Whether balconies or cantilevers count as the "outermost part": the text says outermost extent, so yes. Treat any projection as included [UNVERIFIED as to practice for sunshades and fins].

### 2e. FAR and open-space caps in MR33 itself [SECONDARY-only]

- **ข้อ 5:** «…ต้องมีค่าสูงสุดของอัตราส่วนพื้นที่อาคารรวมกันทุกชั้นของอาคารทุกหลังต่อพื้นที่ดินที่ใช้เป็นที่ตั้งอาคารไม่เกิน 10 ต่อ 1». This is a national FAR cap of **10:1** on the plot of a high-rise or extra-large building, counting all buildings on it. The zoning FAR also applies; take the lower.
- **ข้อ 6:** open space ≥ 30% of the plot for residential use; see §1d.
- **ข้อ 7:** basement floors must have separate ventilation and wastewater systems, and «ห้ามใช้เป็นที่อยู่อาศัย» (no residential use).
- **ข้อ 8:** basements deeper than 3 levels or more than 7 m below the front road level need lifts and a pressurised fire stair.
- **ข้อ 22:** at least 2 fire stairs, ≤ 60 m apart along the walking route.
- **ข้อ 28:** a protected firefighting lobby ≥ 6 m² with narrow side ≥ 2.50 m on every floor (dimensions as amended by MR69).

---

## 3. Floor area for FAR (พื้นที่อาคารรวม)

### 3a. The plan's FAR definition [VERIFIED-primary]

Source: กฎกระทรวงให้ใช้บังคับผังเมืองรวมกรุงเทพมหานคร พ.ศ. 2556, ข้อ 4. RG เล่ม 130 ตอนที่ 41 ก, 16 May 2556, p. 2. Gazette facsimile: https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf

> “อัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดิน” หมายความว่า อัตราส่วนพื้นที่อาคารรวมทุกชั้นของอาคารทุกหลังต่อพื้นที่ดินที่ใช้เป็นที่ตั้งอาคาร

- English: FAR = total floor area of **all storeys of all buildings** ÷ site area.
- The plan **does not define** "พื้นที่อาคาร" (floor area) itself, and has no list of exclusions such as parking, balconies or basements.
- I searched the whole 82-page text for จอดรถ, ไม่รวม and ใต้ดิน. The only floor-area carve-out is the bonus clause below.

### 3b. Parking is not excluded, except bonus public parking: plan 2556 ข้อ 54 [VERIFIED-primary]

> ข้อ 54 การใช้ประโยชน์ที่ดินประเภทอาคารสาธารณะตามกฎหมายว่าด้วยการควบคุมอาคาร ที่ตั้งอยู่ภายในระยะ 500 เมตร จากบริเวณโดยรอบสถานีรถไฟฟ้าขนส่งมวลชน … หากเจ้าของที่ดินหรือผู้ประกอบการได้จัดให้มีที่จอดรถยนต์สำหรับประชาชนเป็นการทั่วไปเพิ่มขึ้นจากจำนวนที่จอดรถยนต์ของอาคารสาธารณะนั้น ให้มีอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินเพิ่มได้ไม่เกินร้อยละยี่สิบ โดยพื้นที่อาคารรวมที่เพิ่มขึ้นต้องไม่เกิน 30 ตารางเมตรต่อที่จอดรถยนต์ที่เพิ่มขึ้น 1 คัน
> พื้นที่จอดรถยนต์ที่เพิ่มขึ้นให้ได้รับการยกเว้นไม่ต้องนำมาพิจารณาอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินและอัตราส่วนของที่ว่างต่อพื้นที่อาคารรวม

**English:** only the **additional public park-and-ride parking** of a *public building* within 500 m of a mass-transit station is exempt from FAR and OSR. That exemption only makes sense if parking otherwise counts.

**Inference [VERIFIED-primary text, inference UNVERIFIED as official interpretation]**
- Under the 2556 plan, **ordinary parking floors, ramps and aisles count** toward FAR.
- A condominium is not a "public building", so ข้อ 54 does not help it.
- The other bonuses, each ≤ 20%, combined ≤ 20% under ข้อ 57:
  - ข้อ 52: affordable housing;
  - ข้อ 53: public open space, for public buildings in ย.8–ย.10 and พ.2–พ.5 only;
  - ข้อ 55: rain-water retention at ≥ 1 m³ per 50 m² of land, giving +5% and up to +20% pro rata;
  - ข้อ 56: green-building certification, +5% to +20% by level. This applies to "อาคารตามกฎหมายว่าด้วยการควบคุมอาคาร", so condominiums are eligible.

### 3c. Which floor-area definition fills the gap [UNVERIFIED as to formal cross-reference; definitions themselves verified]

- **BMA Ordinance 2544, ข้อ 5(62)** [VERIFIED-primary, two copies]: «“พื้นที่อาคาร” หมายความว่า พื้นที่ของพื้นของอาคารทุกชั้นที่บุคคลเข้าอยู่หรือเข้าใช้สอยได้ภายในขอบเขตด้านนอกของคาน หรือภายในพื้นนั้น หรือภายในขอบเขตด้านนอกของผนังของอาคาร และหมายความรวมถึงเฉลียงหรือระเบียงด้วย». This has no roof-deck exclusion.
- **MR33 (MR50 version)**: same wording, but "…แต่ไม่รวมพื้นดาดฟ้าและบันไดนอกหลังคา" [SECONDARY-only].
- **Practical reading** [UNVERIFIED]. These are my inferences from the definitions:
  - floor area is gross, to the outer face of walls or beams;
  - balconies and verandas: **counted**;
  - corridors, lobbies, lift lobbies and stairs inside the building: counted, because people use them;
  - parking floors, ramps and drive aisles: **counted**, since people enter them and ข้อ 54 implies it;
  - basements: counted, since people use them; neither text excludes them;
  - roof deck (open): **excluded** under MR33, and in practice under the BMA too;
  - machine rooms and lift-motor rooms on the roof: commonly counted if enclosed and accessible;
  - vertical shafts and voids: commonly not counted, since no floor exists.
- Confirm all of these with BMA สำนักการโยธา or สำนักผังเมือง before treating them as rules.
- **The new draft Bangkok plan (4th revision)** proposes parking reductions near transit and new bonuses. News reports suggest promulgation around 2570 (2027), so the 2556 plan, as extended, is still the operative text on 2 Dec 2026 [SECONDARY-only; see zoning research]. Re-check its FAR definition, because a parking-exclusion change has been discussed in the press [UNVERIFIED].

**How to implement:** use GFA = Σ over storeys (including basements and parking) of the area inside the outer wall or beam line, plus balconies, minus the open roof deck, external open stairs, and shafts or voids with no floor. Expose each item as a toggle with a note, because the treatment of individual items is [UNVERIFIED].

---

## 4. Bangkok Building Control Ordinance B.E. 2544 (ข้อบัญญัติกรุงเทพมหานคร เรื่อง ควบคุมอาคาร พ.ศ. 2544)

**Sources**
- RG เล่ม 118 ตอนพิเศษ 75 ง, 3 Aug 2544.
- Text checked in two concordant copies:
  - ASA consolidated: https://download.asa.or.th/03media/04law/cba/bb/bb44-03.pdf
  - BMA data-centre edition (file name ends "ศูนย์ข้อมูลกรุงเทพ"), mirrored at https://www.ckenso.com/wp-content/uploads/2018/12/ (full URL in conversation log).
  - The BMA portal copy (https://webportal.bangkok.go.th/public/user_files_editor/75/basic_info/Laws/03_Yota/Legis_Building_2544.pdf) returned 403.
- Tag: [VERIFIED-primary] (official BMA edition via mirror, cross-checked).
- I found no amending ordinance to the 2544 ordinance in my searches [UNVERIFIED that none exists].

**Rules that differ from or add to MR55**

| Ordinance clause | Rule (English summary) | Different from MR55? |
|---|---|---|
| ข้อ 5(4) "เขตทาง" | «ความกว้างรวมของทางระหว่างแนวที่ดินทั้งสองด้าน ซึ่งรวมความกว้างของผิวจราจร ทางเท้า ที่ว่างสำหรับปลูกต้นไม้ คูน้ำ และอื่นๆ เข้าด้วย». Road width means property line to property line. | Defines the W used in setbacks |
| ข้อ 5(7) height | «ส่วนสูงของอาคารวัดตามแนวดิ่งจากระดับถนนขึ้นไปถึงส่วนของอาคารที่สูงที่สุด». Measured from **road level**. | Datum is road level, not ground |
| ข้อ 5(14) basement | Floor more than 1.20 m below ground. | New |
| ข้อ 49 | 2:1 rule, plus the ≥ 80 m road / 100 m / 12 m access override (§1b). | Adds override |
| ข้อ 50 | Road setbacks with the same 6 m / 1/10 / 2 m bands as MR55 ข้อ 41. It **adds "อาคารขนาดใหญ่"** and **exempts residential buildings ≤ 3 storeys, or ≤ 10 m, and ≤ 1,000 m²**. Para 1 also bans any projection into the setback except a fence ≤ 2 m: «มิให้มีส่วนของอาคารล้ำเข้ามาในแนวร่นดังกล่าว ยกเว้นรั้วหรือกำแพงกั้นแนวเขตที่สูงไม่เกิน 2 เมตร». | Adds scope and the projection ban |
| ข้อ 51 | Corner plots on roads 3–8 m wide with a turn angle < 135°: fence splay ≥ 4 m at equal angles; nothing may project into the splay. | Narrows MR55 ข้อ 5's road band |
| ข้อ 52(1)(2) | Open space 30% of **land area** for residential, 10% for others. | MR55 uses 30% of the largest floor |
| **ข้อ 52(6)** | Commercial buildings, factories, warehouses, public buildings, and buildings > 2 storeys or > 8 m (except residential ≤ 3 storeys) **that are not on a public road** need **front open space ≥ 6 m wide, or ≥ 12 m if > 3 storeys**. This space must be continuous for at least **1/6 of the building's outer perimeter** (connected side yards may count), must connect to an internal road ≥ 6 m wide leading to the public road, and any drive-through under the building needs ≥ 5 m clear height. It may be shared with other buildings' open space. | **Bangkok only** ("L/6 rule") |
| **ข้อ 53** | Buildings **on** a public road (so exempt from 52(3)/(6)): «แนวอาคารด้านที่ประชิดติดริมทางสาธารณะ ต้องมีความยาวมากกว่า 1 ใน 8 ส่วนของความยาวเส้นรอบรูปภายนอกของอาคาร ทั้งนี้ แนวอาคารด้านที่ประชิดติดทางสาธารณะต้องห่างทางสาธารณะไม่เกิน 20 เมตร». The road-facing façade must be **longer than 1/8 of the outer perimeter** and lie **≤ 20 m** from the public road. | **Bangkok only** ("L/8 rule") |
| ข้อ 54 | Openings or balcony edges facing private land: storeys ≤ 2 or ≤ 9 m: 2 m; storey ≥ 3 or > 9 m: 3 m. | Per-storey version of MR55 ข้อ 50 |
| ข้อ 55 | Open space **around the building** ≥ 1 m (H ≤ 15 m) or ≥ 2 m (H > 15 m), not shareable except with a high-rise or extra-large building's open space. | Bangkok only. Overrides MR55's 0.5 m and on-boundary options for buildings > 15 m |
| ข้อ 117 | Alterations to pre-2544 permitted buildings are exempt if height, footprint and condition rules are met. | Transitional |

**How to implement the Bangkok-only rules**
- **ข้อ 53 (L/8):** compute the façade length within ≤ 20 m of the public-road boundary (`L_front`) and the footprint perimeter `P`. Check `L_front > P/8`. If it fails, ข้อ 52(6) applies instead: provide a ≥ 12 m front open space (> 3 storeys) whose continuous length is ≥ P/6, plus a ≥ 6 m internal road to the public road.
- **ข้อ 55:** inset 2 m all round for buildings > 15 m.

**Ambiguities**
- Which perimeter: the ground-floor footprint, the largest floor, or the tower? Practice uses the outer perimeter of the building at ground level [UNVERIFIED].
- How the 1/6 front space is "continuous" around corners.
- Whether a buildable podium counts as part of "the building" when measuring the tower perimeter.

### 4a. Height restrictions in specific areas (บริเวณห้ามก่อสร้าง)

ASA keeps an index of BMA area-restriction ordinances: https://asa.or.th/bb-zonings/. For the Sukhumvit corridor:

- **Benchakitti Park, Khlong Toei** (ข้อบัญญัติ กทม. 2547, RG 121/38ง; amended (No. 2) 2557, RG 131/188ง) [VERIFIED wording in the ASA consolidated copy, SECONDARY-only]:
  - after 2557 only "บริเวณที่ 1" survives, which is the former Tobacco Monopoly land between Khlong Nang Hong, Ratchadaphisek and the Chaloem Mahanakhon Expressway;
  - inside it, buildings > 23 m are banned except government recreational buildings;
  - height is measured from the centre of the nearest road (ข้อ 7);
  - the former zones 2–6 around the park were **repealed**.
  - https://download.asa.or.th/03media/04law/cba/bb/bb47-04r.pdf
- **Ratchadaphisek (Sunthon Kosa–Sukhumvit), 2530**: https://download.asa.or.th/03media/04law/cba/bb/bb30-03.pdf
- **Parallel road to the Ram Inthra–Sukhumvit 63 (Ekkamai) expressway, 2540**: https://download.asa.or.th/03media/04law/cba/bb/bb40-03.pdf
- **Sukhumvit 77 (On Nut), 2535**: https://download.asa.or.th/03media/04law/cba/bb/bb35-04.pdf
- The last three are scanned PDFs with no text layer, so I could not read their restrictions. They are road-corridor ordinances, typically banning certain building types within a band of the road. **[UNVERIFIED]** Check any plot near those roads manually.
- **Suvarnabhumi Airport surroundings** (BMA 2563, ASA item 8.1) and aviation obstacle-limitation height rules: probably not binding in inner Sukhumvit, but unverified for outer Sukhumvit / Bang Na [UNVERIFIED].
- **Rail transit zones (emerging):** on 22 Sep 2569 the Cabinet approved in principle a draft MR under the Rail Transport Act B.E. 2568 s. 26. It would define a rail-system zone of ≥ 3 m each side of the structure and a safety zone of ≥ 10 m beyond that for elevated and at-grade lines, which includes the BTS on Sukhumvit Road. Building restrictions inside these zones are not yet known (InfoQuest, 22 Sep 2569). Status: **draft, not in the Gazette** as far as I found [SECONDARY-only]. Flag plots within ~13 m of the BTS structure.

---

## 5. Parking for condominiums

### 5a. MR7 (B.E. 2517), as amended by MR41 (2537, repealed ข้อ 5) and MR64 (2555)

Source: https://download.asa.or.th/03media/04law/cba/mr/mr17-07-upd64.pdf; original RG เล่ม 91 ตอนที่ 86, 21 May 2517 [SECONDARY-only]. Note that MR7 was issued under the 2479 Act and continues in force under the BCA.

- ข้อ 1(8) defines อาคารชุด for this MR (not the Condominium Act meaning): «อาคารหรือส่วนหนึ่งส่วนใดของอาคารที่ใช้เป็นที่พักอาศัยหลายครอบครัว โดยแต่ละครอบครัวมีห้องนอน ครัวไฟ ห้องส้วมและห้องน้ำเป็นอิสระและมีทางเดินและบันไดขึ้นชั้นบนหรือลิฟท์ใช้ร่วมกัน».
- ข้อ 2(3): parking is required for «อาคารชุดที่มีพื้นที่แต่ละครอบครัวตั้งแต่ 60 ตารางเมตรขึ้นไป», that is, condominiums with units ≥ 60 m². ข้อ 2(7): also for «อาคารขนาดใหญ่» (large buildings).
- ข้อ 1(12), large building for MR7: height from road ≥ 15 m with > 1,000 m², **or** > 2,000 m² in total or on any floor.
- ข้อ 3(1), Bangkok's former Nakhon Luang municipal area:
  - (ค) «อาคารชุด ให้มีที่จอดรถยนต์ไม่น้อยกว่า 1 คันต่อ 1 ครอบครัว»: **1 space per unit** (units ≥ 60 m²);
  - (ซ) «อาคารขนาดใหญ่ ให้มีที่จอดรถยนต์ตามจำนวนที่กำหนดของแต่ละประเภทของอาคารที่ใช้เป็นที่ประกอบกิจการในอาคารขนาดใหญ่นั้นรวมกัน หรือให้มีที่จอดรถยนต์ไม่น้อยกว่า 1 คันต่อพื้นที่อาคาร 120 ตารางเมตร เศษของ 120 ตารางเมตร ให้คิดเป็น 120 ตารางเมตร ทั้งนี้ให้ถือที่จอดรถยนต์จำนวนที่มากกว่าเป็นเกณฑ์»: the **greater** of the sum of per-use requirements and **1 space per 120 m²** of floor area, with a partial 120 m² rounded up.
- ข้อ 3(2), other municipalities: condominiums need 1 space per 2 units; large buildings 1 per 240 m².
- ข้อ 6: parking must be within the building's site, or within ≤ 200 m if outside.
- ข้อ 8: driveway ≥ 6 m (one-way ≥ 3.50 m). The entry centreline must be ≥ 20 m from the start of the curve at an intersection, and ≥ 50 m from the toe of a bridge ramp.

### 5b. BMA Ordinance 2544, Chapter 9 [VERIFIED-primary, two copies]

- ข้อ 83(3): parking is required for «อาคารอยู่อาศัยรวมหรืออาคารชุด ที่มีพื้นที่ห้องชุดแต่ละห้องชุดตั้งแต่ 60 ตารางเมตรขึ้นไป» (multi-family residential or condominium buildings with units ≥ 60 m²). ข้อ 83(16): for every large building.
- ข้อ 84(3): «อาคารอยู่อาศัยรวมหรืออาคารชุด ให้มีที่จอดรถ 1 คันต่อ 1 ห้องชุด» (1 space per unit).
- ข้อ 84(16): «อาคารขนาดใหญ่ ให้มีที่จอดรถ 1 คันต่อพื้นที่อาคาร 120 ตารางเมตร หรือให้มีที่จอดรถตามจำนวนที่กำหนดของแต่ละประเภทของอาคารที่ใช้เป็นที่ประกอบกิจการในอาคารขนาดใหญ่นั้นรวมกัน ทั้งนี้ ให้ถือที่จอดรถจำนวนที่มากกว่าเป็นเกณฑ์บังคับ…» (1 per 120 m² of floor area, or the sum per use, whichever is greater).
- ข้อ 85: compute by use or by building type, whichever gives more; any fraction in each use counts as 1 space.
- ข้อ 86, stall size:

| Stall layout | Width | Length |
|---|---|---|
| Perpendicular to the aisle | 2.40 m | 5.00 m |
| Parallel, or angle < 30° | 2.40 m | 6.00 m |
| Angle ≥ 30° | 2.40 m | 5.50 m |

- ข้อ 88, access and aisles:

| Element | Minimum width |
|---|---|
| Two-way access | 6 m |
| One-way access | 3.50 m |
| Aisle, parking angle < 30° | 3.50 m |
| Aisle, angle 30–60° | 5.50 m |
| Aisle, angle > 60° | 6.00 m |

- ข้อ 87: off-site parking ≤ 200 m.
- ข้อ 89: entry ≥ 20 m from an intersection curve.
- ข้อ 90: a car park with ≥ 15 spaces must connect to a public road ≥ 6 m wide, continuing to a wider road.
- ข้อ 91: entry ≥ 50 m from the toe of a bridge ramp.
- ข้อ 5(103): a parking building (อาคารจอดรถ) is ≥ 10 spaces, or ≥ 300 m² of parking, aisles and turning area inside a building.

**Practical formula for a Sukhumvit condominium** (which is always a "large building")

```
required = max( Σ_use ,  ceil(GFA_for_parking / 120) )
Σ_use    = n_units_≥60m² × 1  (+ any commercial / office / restaurant components at their own rates)
```

Units under 60 m² carry no per-unit requirement, but they are still caught by the 1/120 m² large-building rule.

**Open points [UNVERIFIED]**
- Is the "พื้นที่อาคาร" used in the 1/120 m² rule computed **excluding** the parking floors, aisles and ramps? Practice widely does exclude them, otherwise the calculation becomes circular, but I found **no primary text** saying so.
- MR41 (2537) may contain further dimension rules; I did not read it.
- The draft 4th-revision Bangkok plan proposes parking reductions of about 25% within 500 m (800 m for interchange stations) of transit stations. This is not in force [SECONDARY-only, press].

### 5c. Is parking exempt from FAR?

No, under the current 2556 plan (see §3b). The only exemption is bonus public parking for public buildings near stations under ข้อ 54 [text VERIFIED-primary; general conclusion an inference].

---

## 6. Condominium-specific requirements

### 6a. EIA threshold [VERIFIED-primary for the 2561 notification; SECONDARY-official for the current 2566 text]

- **Current instrument:** ประกาศกระทรวงทรัพยากรธรรมชาติและสิ่งแวดล้อม เรื่อง กำหนดโครงการ กิจการ หรือการดำเนินการ ซึ่งต้องจัดทำรายงานการประเมินผลกระทบสิ่งแวดล้อม และหลักเกณฑ์ วิธีการ และเงื่อนไขในการจัดทำรายงานการประเมินผลกระทบสิ่งแวดล้อม **พ.ศ. 2566, signed 20 Dec 2566**, "และที่แก้ไขเพิ่มเติม" (with amendments).
  - ONEP's public handbook confirms this is the current basis: https://www.onep.go.th/wp-content/uploads/2025/09/eia-people-handbook-rev5.pdf (effective 31/08/2568).
  - An amendment draft from 2568 changes rows 20 and 27 only (https://www.onep.go.th/wp-content/uploads/2025/01/09065925680124.pdf).
- **Row 31, Annex 4** (EIA, not IEE), as reproduced by ONEP in its official 2567 publication (https://www.onep.go.th/wp-content/uploads/2024/11/eiathailand2567.pdf):

> 31 อาคารอยู่อาศัยรวมตามกฎหมายว่าด้วยการควบคุมอาคาร — ที่มีจำนวนห้องชุดหรือห้องพักตั้งแต่ 80 ห้องขึ้นไป หรือมีพื้นที่ใช้สอยตั้งแต่ 4,000 ตารางเมตรขึ้นไป — ในขั้นขออนุญาตก่อสร้าง หรือหากใช้วิธีการแจ้งต่อเจ้าพนักงานท้องถิ่นตามกฎหมายว่าด้วยการควบคุมอาคาร โดยไม่ยื่นขอรับใบอนุญาต ให้เสนอในขั้นการแจ้งต่อเจ้าพนักงานท้องถิ่น แล้วแต่กรณี

  English: multi-family residential buildings under the building-control law with **≥ 80 units or rooms, or ≥ 4,000 m² of usable area**. The full EIA must be submitted at the building-permit stage, or at the s. 39 ทวิ notification stage.
- The wording is identical in the 2561 notification (RG เล่ม 136 ตอนพิเศษ 3 ง, 4 Jan 2562, Annex 4 row 31; facsimile https://download.asa.or.th/03media/04law/eqa/ma62.pdf).
- Row 27 also applies: a high-rise ≥ 23 m or ≥ 10,000 m² needs an EIA if it is
  - next to the main rivers listed in Annex 2 (the Chao Phraya, not Sukhumvit canals);
  - used for retail or wholesale; or
  - used as private offices.
  - This matters for mixed-use podiums.
- **How to implement:** flag an EIA when `units ≥ 80 OR usable_area ≥ 4,000 m²`.
- **Ambiguity:** "พื้นที่ใช้สอย" (usable area) is not the same as FAR floor area. ONEP practice for what it includes, such as whether parking counts, is not given in the notification [UNVERIFIED]. In practice almost every Sukhumvit high-rise condominium triggers the threshold anyway. Note also that permits cannot issue until the EIA is approved (NEQA s. 50 et seq.) [SECONDARY-only].

### 6b. Condominium Act B.E. 2522

The Act has no geometric building rules. Physical rules come from the BCA, as above. Points that affect design:
- **Foreign-ownership quota:** foreigners may together hold at most **49% of the total unit area** in the building, counted at registration. This affects unit-mix and area planning. I could only reach secondary sources; the section number is s. 19 จัตวา (as amended by Act No. 4, 2551) [SECONDARY-only; verify on Krisdika].
- The land and building must be registered under s. 6, which requires the building permit and completed construction [UNVERIFIED detail].
- Unit-area measurement rules for title (ห้องชุด area), set by DOL regulations: not researched [UNVERIFIED].

---

## 7. Summary checklist for the envelope engine

| # | Check | Rule | Tag |
|---|---|---|---|
| 1 | Road setback | MR55 ข้อ 41 / BMA ข้อ 50: W < 10 → 6 m from centreline; 10–20 → W/10 from boundary; > 20 → 2 m. No projections except a fence ≤ 2 m. | VERIFIED-primary |
| 2 | Canal setback | MR55 ข้อ 42: < 10 m wide → 3 m; ≥ 10 m → 6 m; lakes → 12 m | VERIFIED-primary |
| 3 | 2:1 height plane | MR55 ข้อ 44–46 / BMA ข้อ 49 | VERIFIED-primary |
| 4 | Openings to boundary, H < 23 m | 2 m (≤ 9 m or storeys 1–2) / 3 m (> 9 m or storey ≥ 3); solid wall ≥ 0.5 m (or on the boundary if ≤ 15 m with consent) | VERIFIED-primary |
| 5 | All-round open space (Bangkok) | ≥ 1 m (H ≤ 15) / ≥ 2 m (H > 15) | VERIFIED-primary |
| 6 | High-rise / extra-large: 6 m to boundaries and roads incl. basements | MR33 ข้อ 4 | SECONDARY-only |
| 7 | High-rise / extra-large access | 12 m frontage on a public road ≥ 10 m (≥ 18 m if > 30,000 m²) plus a 12 m clear corridor | SECONDARY-only |
| 8 | 6 m uncovered fire road round the building; 3×10 m fire-truck stand; 2.4×7 m ambulance bay; 10×10 m roof refuge | MR33 ข้อ 3, 29, 29/1 | SECONDARY-only |
| 9 | Open space | ≥ max(30% plot [BMA 52 / MR33 6], 30% largest floor [MR55 33], zoning OSR × GFA) | mixed |
| 10 | FAR | ≤ min(zoning FAR (+ bonus ≤ 20%), 10:1 [MR33 ข้อ 5]); GFA includes parking | text verified; inference UNVERIFIED |
| 11 | L/8 frontage or L/6 + 12 m front space | BMA ข้อ 52(6), 53 | VERIFIED-primary |
| 12 | Parking | max(units ≥ 60 m² × 1, ceil(GFA/120)); stalls 2.4×5.0; aisles 6 m at 90° | BMA verified; GFA basis UNVERIFIED |
| 13 | EIA flag | ≥ 80 units or ≥ 4,000 m² usable | VERIFIED (2561 Gazette; 2566 via ONEP) |
| 14 | Area ordinances | Benchakitti zone 1 ≤ 23 m; Ratchada–Sukhumvit, Ekkamai and On Nut corridor ordinances not read | partly UNVERIFIED |

## 8. Open questions

1. GFA basis for the 1/120 m² parking rule: does it exclude parking areas? No primary text found.
2. Treatment in FAR of machine rooms, enclosed roof structures, shafts and basements. The plan is silent; this needs a BMA interpretation.
3. The 2:1 rule on curved or variable roads and with multiple "nearest" roads. No official method; I suggest a conservative per-point perpendicular distance.
4. Whether MR33 ข้อ 3's 6 m road must form a complete ring. There is also a pending (2568) draft amendment to MR33 ข้อ 2–3 whose Gazette status is unknown.
5. Restrictions in the scanned BMA road-corridor ordinances near Sukhumvit (Ratchada–Sukhumvit 2530, Ekkamai 2540, On Nut 2535).
6. The 2569 draft rail-transit safety-zone MR (≥ 3 m + 10 m from the BTS structure): content and effect on construction once gazetted.
7. Whether the new Bangkok Comprehensive Plan (4th revision, expected around 2570) changes the FAR floor-area definition or parking treatment.
8. Primary verification of MR33 as amended by MR50 and MR69, MR68, and MR7 against the Royal Gazette. Ratchakitcha was unreachable (HTTP 403); I used ASA consolidations only.

---

## Follow-ups: what changes by building type (condo, hotel, office, low-rise residential baseline)

### F1. How each type is classified (this drives open space, setbacks and bonuses)

**Definitions, MR55 ข้อ 1** [VERIFIED-primary, Krisdika text]. BMA ข้อ 5(106), (109), (112), (113) use the same wording [VERIFIED-primary].
- **อาคารสาธารณะ (public building):** «อาคารที่ใช้เพื่อประโยชน์ในการชุมนุมคนได้โดยทั่วไป เพื่อกิจกรรมทางราชการ การเมือง การศึกษา การศาสนา การสังคม การนันทนาการ หรือการพาณิชยกรรม เช่น โรงมหรสพ หอประชุม **โรงแรม** โรงพยาบาล … ห้างสรรพสินค้า ศูนย์การค้า … อาคารจอดรถ …». So **a hotel is named as a public building.**
- **อาคารพาณิชย์ (commercial building):** «อาคารที่ใช้เพื่อประโยชน์ในการพาณิชยกรรม หรือบริการธุรกิจ …». MR55 adds «…และให้หมายความรวมถึงอาคารอื่นใดที่ก่อสร้างห่างจากถนนหรือทางสาธารณะไม่เกิน 20 เมตร ซึ่งอาจใช้เป็นอาคารเพื่อประโยชน์ในการพาณิชยกรรมได้». An office ("สำนักงาน", defined separately as «อาคารหรือส่วนหนึ่งส่วนใดของอาคารที่ใช้เป็นสำนักงานหรือที่ทำการ») is **not named** as a public building. It falls under "อาคารพาณิชย์ (บริการธุรกิจ)" or "อาคารอื่นซึ่งไม่ได้ใช้เป็นที่อยู่อาศัย". Which label applies is [UNVERIFIED], but both give the same open-space result.
- **Condominium:** multi-family residential (อาคารอยู่อาศัยรวม), and also "อาคารชุด" (BMA ข้อ 5(105)). It is **not a public building**.
- **อาคารอยู่อาศัย (residential building):** «อาคารซึ่งโดยปกติบุคคลใช้อยู่อาศัยได้ทั้งกลางวันและกลางคืน ไม่ว่าจะเป็นการอยู่อาศัยอย่างถาวรหรือชั่วคราว». The words "temporary residence" could also pull a hotel in. **Ambiguity:** a hotel is named as a public building, yet hotel rooms arguably count as temporary residence. The proviso in ข้อ 33(2) ("ถ้าใช้เป็นที่อยู่อาศัยด้วย → ตาม (1)") makes the open-space result unclear.
  - Suggested tool default: treat a hotel as a public building (10%), with a "conservative 30%" toggle.
  - That this is what BMA does in practice is [UNVERIFIED].
- **BCA s. 4** has no definition of "อาคารสาธารณะ" [VERIFIED-primary, Krisdika text]. Its type-based definitions are อาคารสูง, อาคารขนาดใหญ่พิเศษ and **อาคารชุมนุมคน** (assembly building: a building or part of one used for gathering people with ≥ 1,000 m² of area, or ≥ 500 people; added by BCA No. 3, 2543). An assembly building mainly triggers fire-safety and periodic-inspection regimes, not envelope rules. A hotel ballroom of ≥ 1,000 m² could trigger it.

### F2. Open space: exact base and percentage (also answers item 5)

| Source | Base | Residential (condo, townhouse) | Non-residential (hotel*, office) | Mixed with residential | Applies to | Tag |
|---|---|---|---|---|---|---|
| MR55 ข้อ 33 | **largest single floor area** of the building («พื้นที่ชั้นใดชั้นหนึ่งที่มากที่สุดของอาคาร») | 30% | 10% («ห้องแถว ตึกแถว อาคารพาณิชย์ โรงงาน อาคารสาธารณะ และอาคารอื่นซึ่งไม่ได้ใช้เป็นที่อยู่อาศัย») | 30% | all buildings (MR55 has no high-rise exclusion) | VERIFIED-primary |
| BMA ข้อ 52(1)(2) | **land area** («พื้นที่ที่ดิน») | 30% | 10% («ห้องแถว ตึกแถว อาคารพาณิชย์ โรงงาน อาคารสาธารณะและอาคารอื่น ซึ่งไม่ได้ใช้เป็นที่อยู่อาศัย») | 30% | all buildings in Bangkok | VERIFIED-primary |
| MR33 ข้อ 6 | **site area** («พื้นที่ดินที่ใช้เป็นที่ตั้งอาคาร») | 30% | 10% («อาคารพาณิชย์ โรงงาน อาคารสาธารณะ และอาคารอื่นที่ไม่ได้ใช้เป็นที่อยู่อาศัย») | 30% («ถ้าอาคารนั้นใช้เป็นที่อยู่อาศัยรวมอยู่ด้วย») | only buildings ≥ 23 m (to roof deck) or ≥ 10,000 m² | SECONDARY-only |
| Plan 2556 OSR | **total floor area** | zone-specific | zone-specific | zone-specific | all buildings | VERIFIED-primary (definition) |

\* Hotel at 10% is subject to the ambiguity in F1.

**Condo by case**
- **Condo < 23 m and < 10,000 m²:** MR55 33(1) and BMA 52(1) apply. Required = max(0.30 × largest floor, 0.30 × land, OSR × GFA). Because a floor plate can't normally exceed the plot, BMA's 30% of land will usually govern over MR55.
- **Condo ≥ 23 m or ≥ 10,000 m²:** add MR33 ข้อ 6(1), also 30% of land. The result is the same as BMA, so the binding term is max(0.30 × land, OSR × GFA).

**Mixed-use toggle:** any residential component (for example serviced apartments over an office podium) raises the whole building to 30% under all three rules.

### F3. Other type-specific geometry

- **MR55 ข้อ 41 para 2 (road setback bands)** [VERIFIED-primary]. Public buildings (hotels) and commercial buildings (offices) are covered by type at **any height**. Residential buildings, condos included, are covered only when > 2 storeys or > 8 m. For mid- and high-rise buildings the result is identical across types; it differs only for low-rise. Para 1 (road < 6 m → 3 m from the centreline) covers everything.
- **BMA ข้อ 50.** The same bands also cover "อาคารขนาดใหญ่". It **exempts residential buildings ≤ 3 storeys or ≤ 10 m and ≤ 1,000 m²**, which matters for the townhouse baseline. Note that MR55 ข้อ 41 para 2 still lists บ้านแถว (townhouses) by name, so a townhouse still needs the MR55 setback [VERIFIED-primary text; how the two combine is UNVERIFIED].
- **BMA ข้อ 52(6) front open space and ข้อ 53 L/8 frontage** [VERIFIED-primary]. These cover commercial, public and any building > 2 storeys / 8 m except residential ≤ 3 storeys. All three main types are therefore covered once they are mid- or high-rise.
- **BMA ข้อ 52(7), only for commercial, industrial and public buildings** [VERIFIED-primary]: «จะต้องมีที่ว่างโดยปราศจากสิ่งปกคลุมเป็นทางเดินหลังอาคารได้ถึงกัน กว้างไม่น้อยกว่า 2 เมตร». In English: an uncovered rear walkway ≥ 2 m wide, kept clear of buildings, fences, pools and refuse points. This applies to **hotels, and to offices if classed as commercial; not to condos**. To implement, add a 2 m uncovered rear strip that loops to the sides.
- **Bonuses in plan 2556 ข้อ 53 and 54** [VERIFIED-primary text]. Both are limited to «การใช้ประโยชน์ที่ดินประเภทอาคารสาธารณะตามกฎหมายว่าด้วยการควบคุมอาคาร»:
  - ข้อ 53: public open-space bonus in zones ย.8–ย.10 and พ.2–พ.5;
  - ข้อ 54: park-and-ride parking within 500 m of a station, with the extra parking exempt from FAR and OSR;
  - **hotel: eligible.** **Condo: not eligible.** **Office: probably not**, since it is not named as a public building [UNVERIFIED];
  - the ข้อ 55 (water retention) and ข้อ 56 (green building) bonuses apply to all building types.
- **MR33 (high-rise or extra-large)** applies identically to all types. The rules in §2 do not vary by use.
- **Low-rise residential / townhouse baseline (MR55)** [VERIFIED-primary]:
  - ข้อ 3: unit width ≥ 4 m; depth 4–24 m; ground floor ≥ 24 m² per unit.
  - ข้อ 4: at most 10 units or 40 m per row.
  - ข้อ 36: front 3 m and rear 2 m open space to the fence or boundary; 4 m gaps between rows of 10 units or 40 m.
  - ข้อ 33(1): 30% of the largest floor.
- **Townhouse baseline (BMA)** [VERIFIED-primary]:
  - ข้อ 48: side to a neighbour's land ≥ 2 m.
  - ข้อ 55: ≥ 1 m all round (H ≤ 15 m).
  - ข้อ 52(1): 30% of land.

### F4. Parking by type in Bangkok

**BMA Ordinance 2544, ข้อ 83–85** [VERIFIED-primary, two copies]

| Type | Triggered when (ข้อ 83) | Rate (ข้อ 84) |
|---|---|---|
| Condo / multi-family residential | units ≥ 60 m² (83(3)) | **1 per unit** (84(3)); units < 60 m² need none under this line |
| Hotel | every hotel (83(2)) | 84(2): «โรงแรมที่มีห้องพักไม่เกิน 100 ห้อง ให้มีที่จอดรถไม่น้อยกว่า 10 คัน สำหรับห้องพัก 30 ห้องแรก ส่วนที่เกิน 30 ห้องให้มีที่จอดรถ 1 คันต่อจำนวนห้องพัก 5 ห้อง / โรงแรมที่มีห้องพักเกิน 100 ห้อง…สำหรับห้องพัก 100 ห้องแรก ส่วนที่เกิน 100 ห้องให้มีที่จอดรถ 1 คันต่อจำนวนห้องพัก 10 ห้อง». **Plus** hotel halls (ห้องโถง, 83(17)/84(17)): 1 per 10 m² of hall. Restaurants, shops and offices inside the hotel at their own rates. |
| Office | office room area ≥ 300 m² (83(6)) | **1 per 60 m²** (84(6)) |
| Shophouse (ตึกแถว), baseline | always (83(11)) | 1 per unit; if a unit is > 240 m², 1 per 120 m² (84(11)). บ้านแถว (townhouses) are not in the ข้อ 83 list. |
| Any large building (> 2,000 m², or ≥ 15 m and > 1,000 m²) | 83(16) | **max(1 per 120 m², Σ per-use)** (84(16)) |

Hotel formula with N rooms, before halls and other uses:
- N ≤ 30: 10 spaces.
- 30 < N ≤ 100: 10 + ⌈(N−30)/5⌉.
- N > 100: 24 + ⌈(N−100)/10⌉.

**Area measured** (ข้อ 83 last paragraph): for offices, halls and similar uses, «ให้คิดพื้นที่รวมทุกห้องที่ใช้สอยประเภทเดียวกันภายในอาคารโดยไม่รวมพื้นที่ห้องน้ำ ส้วม ลิฟต์ ห้องนิรภัย ห้องเก็บเอกสารที่ไม่มีคนเข้าใช้สอย». That is, the sum of all rooms of that use, excluding toilets, lifts, strongrooms and unoccupied archives.

**Rounding** (ข้อ 85): a fraction in each use counts as one space. Compute by use or by building type and take the larger total.

**MR7 (Bangkok, former Nakhon Luang area)** [SECONDARY-only, ASA consolidated through MR64]
- Hotel: triggered when the hall or commercial area is ≥ 300 m² (ข้อ 2(2), MR64). Rate (ข้อ 3(1)(ข), MR64): 1 per 10 m² of hall **and** 1 per 20 m² of commercial area.
- Office: area ≥ 300 m² → 1 per 60 m² (ข้อ 3(1)(ฉ)).
- Condo: see §5.
- Large building: greater of 1 per 120 m² and the per-use sum.
- Because MR7 and BMA count hotels differently (halls and commercial area vs rooms), compute both and take the larger [UNVERIFIED as official practice; follows from s. 10(1)].

### F5. EIA thresholds by type: current MoNRE notification B.E. 2566, Annex 4

Source: ONEP official reproduction, eiathailand2567.pdf, pp. ~92–93 [VERIFIED as an official ONEP publication; Gazette not fetched]. The rows are identical in the 2561 Gazette text [VERIFIED-primary].

| Type | Annex 4 row | Threshold for a full EIA |
|---|---|---|
| Condo | 31 | **≥ 80 units/rooms, or ≥ 4,000 m² usable area** |
| Hotel | 30 «โรงแรมหรือสถานที่พักตากอากาศตามกฎหมายว่าด้วยโรงแรม» | **≥ 80 rooms, or ≥ 4,000 m² usable area** |
| Office | 27 / 27.3 «อาคารที่ใช้เป็นสำนักงานหรือที่ทำการของเอกชน» | if the building is **high-rise (≥ 23 m) or ≥ 10,000 m²** in total or on any one floor of a single building |
| Retail podium | 27.2 «อาคารที่ใช้ในการประกอบธุรกิจค้าปลีกหรือค้าส่ง» | same trigger as row 27 |

- In all cases the EIA is submitted at the building-permit (or s. 39 ทวิ notice) stage.
- **Pending:** an ONEP draft amendment of 2568 rewrites row 27. It renames 27.2 to "อาคารพาณิชย์…" and adds 27.4 for mixed retail and office use in one building. No Gazette publication found [SECONDARY-only; status UNVERIFIED].
- **Mixed-use toggle:** evaluate each row separately. One building can trigger rows 27, 30 and 31 together.
