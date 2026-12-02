# A. Bangkok Comprehensive Plan: what is in force, and the rules for the Sukhumvit Asok–Phrom Phong corridor

Research date: 2 Dec 2026 (B.E. 2569). Research only. No application code.

## Confidence tags

- **[VERIFIED-primary]**: I read the Thai text myself in a Royal Gazette PDF (เล่ม/ตอน/หน้า header visible), either from the Gazette or from a verbatim mirror of it, or in BMA's own official GIS service.
- **[SECONDARY-only]**: from news sites or professional bodies (for example ASA, the Association of Siamese Architects). I could not check it against the primary text.
- **[UNVERIFIED]**: from memory or inference, and not confirmed.

## How I accessed the sources

- **Royal Gazette site is blocked.** ratchakitcha.soc.go.th returns **HTTP 403** to automated clients, and so do bmaplanning.bangkok.go.th, webportal.bangkok.go.th/cpud and data.go.th. cpd.bangkok.go.th failed TLS, and plan.bangkok.go.th does not resolve.
- **I used ASA mirrors of the Gazette PDFs instead.** ASA (asa.or.th, "ศูนย์ข้อมูลกฎหมายอาคาร") hosts the Gazette PDFs on download.asa.or.th. Each mirrored PDF shows the original Gazette header (เล่ม / ตอน / หน้า / date), so I treat the text as primary. Before production, re-download each one from ratchakitcha.soc.go.th using a browser.
- **BMA's official ArcGIS server is publicly reachable.** It is the City Planning and Urban Development Dept. (สำนักการวางผังและพัฒนาเมือง) server at `https://cpudgiapp.bangkok.go.th/arcgis/rest/services` (see Q5).

---

## Q1. Which Bangkok Comprehensive Plan is legally in force on 2 Dec 2026?

### Answer

The **2013 plan, กฎกระทรวงให้ใช้บังคับผังเมืองรวมกรุงเทพมหานคร พ.ศ. ๒๕๕๖, is still in force.** It has been amended once, by **ข้อบัญญัติกรุงเทพมหานคร เรื่อง ให้ใช้บังคับผังเมืองรวมกรุงเทพมหานคร พ.ศ. ๒๕๖๙** (Gazette 13 Mar 2026, in force from 14 Mar 2026). That amendment changes only the factory rules and adds state medical facilities. **It does not change FAR, OSR or condominium rules.**

The **4th revision (ผังเมืองรวมกรุงเทพมหานคร ปรับปรุงครั้งที่ 4) is still a DRAFT.** It was approved by the provincial planning committee and posted for 90 days (10 Aug – 9 Nov 2026). It has **not** been enacted as a BMA ordinance and **not** published in the Royal Gazette, as far as I can find.

### Evidence table

| # | Fact | Thai original | English | Source | Tag |
|---|---|---|---|---|---|
| 1.1 | The 2556 plan is a Ministerial Regulation in Royal Gazette **เล่ม ๑๓๐ ตอนที่ ๔๑ ก, ๑๖ พฤษภาคม ๒๕๕๖**, signed 9 May 2556 (2013). | "กฎกระทรวง ให้ใช้บังคับผังเมืองรวมกรุงเทพมหานคร พ.ศ. ๒๕๕๖" … "ให้ไว้ ณ วันที่ ๙ พฤษภาคม พ.ศ. ๒๕๕๖" | Ministerial Regulation enforcing the Bangkok Comprehensive Plan B.E. 2556, given 9 May 2013. | Gazette PDF mirror: http://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf (original: ratchakitcha 2556/A/041) | [VERIFIED-primary] |
| 1.2 | It was originally limited to 5 years. | "ข้อ ๑ กฎกระทรวงนี้ให้ใช้บังคับได้มีกําหนดห้าปี" | Cl. 1: this Regulation is in force for five years. | same, หน้า ๑ | [VERIFIED-primary] |
| 1.3 | A correction slip (แก้คำผิด) was published in Gazette **เล่ม ๑๓๐ ตอนที่ ๙๑ ก, ๙ ตุลาคม ๒๕๕๖**. It amends cl. 36 para 1 to read "ริมถนนสาธารณะที่มีขนาดเขตทางตาม (๑) (๒) (๓) และ (๔) หรือริมถนนสาธารณะ", plus clause numbering in cl. 7(3)(ข) and cl. 40(1). | (as quoted) | Errata to cl. 7, 36 and 40. | same PDF, last page | [VERIFIED-primary] |
| 1.4 | Why it did not lapse in May 2018: the Town Planning Act (No. 4) B.E. 2558 removed the fixed lifespan. Plans issued from 9 Sep 2015 have no expiry, and plans still unexpired on 9 Sep 2015 continue until a new plan replaces them. The No. 4 Act is reported as Gazette เล่ม ๑๓๒ ตอนที่ ๘๖ ก หน้า ๗๖, 8 Sep 2558. | ASA page: "ผังเมืองรวมที่ออกใช้บังคับตั้งแต่ 9 ก.ย. 2558 ไม่มีวันสิ้นสุดอายุใช้บังคับ ส่วนผังเมืองรวมที่ยังไม่สิ้นสุดอายุใช้บังคับ ณ วันที่ 9 ก.ย. 2558 ให้คงใช้บังคับต่อไปได้จนกว่าจะมีผังเมืองรวมฉบับใหม่ออกมาใช้บังคับแทน" | Plans issued from 9 Sep 2015 never expire; plans unexpired on that date continue until replaced. | https://asa.or.th/mr-cp/ (also a search-result snippet citing the No. 4 Act's Gazette reference). I could not open the Gazette text of the 2558 Act (403). | [SECONDARY-only] for the mechanism. The outcome (still in force) is primary; see 1.6. |
| 1.5 | The Town Planning Act B.E. 2562 (Gazette **เล่ม ๑๓๖ ตอนที่ ๗๑ ก, ๒๙ พฤษภาคม ๒๕๖๒**) keeps old ministerial-regulation plans in force until a new MoI notification or local ordinance replaces them (s.111 para 1). Until then, those plans can be amended in part by a MoI notification or a local ordinance (s.111 para 2). | "มาตรา ๑๑๑ บรรดากฎกระทรวงให้ใช้บังคับผังเมืองรวมที่ยังมีผลใช้บังคับอยู่ในวันก่อนวันที่พระราชบัญญัตินี้ใช้บังคับ ให้มีผลใช้บังคับได้ต่อไปจนกว่าจะมีประกาศกระทรวงมหาดไทยหรือข้อบัญญัติท้องถิ่นให้ใช้บังคับผังเมืองรวมใช้บังคับในพื้นที่เดียวกัน / ในระหว่างที่ยังไม่มีประกาศกระทรวงมหาดไทยหรือข้อบัญญัติท้องถิ่นตามวรรคหนึ่ง การแก้ไขหรือยกเลิกกฎกระทรวงให้ใช้บังคับผังเมืองรวมเฉพาะบริเวณหรือเฉพาะส่วนหนึ่งส่วนใด … ให้กระทําได้โดยประกาศกระทรวงมหาดไทยหรือข้อบัญญัติท้องถิ่น" | Old-law plans in force on the eve of this Act stay in force until a new MoI notification or local ordinance takes effect in the same area. Meanwhile they may be partly amended by MoI notification or local ordinance. | Act PDF mirror: http://download.asa.or.th/03media/04law/cpa/cpa62.pdf (s.111, หน้า ๖๙–๗๐) | [VERIFIED-primary] |
| 1.6 | Under the 2562 Act, new plans take the form of a MoI notification or local ordinance (for Bangkok, a ข้อบัญญัติกรุงเทพมหานคร). They take effect once published in the Gazette. If several plans cover the same area, the later one prevails. | "มาตรา ๓๓ ผังเมืองรวมให้ออกเป็นประกาศกระทรวงมหาดไทยหรือข้อบัญญัติท้องถิ่น … ข้อบัญญัติท้องถิ่น เมื่อได้ประกาศในราชกิจจานุเบกษาแล้ว ให้ใช้บังคับได้ … ให้ใช้บังคับผังเมืองรวมที่ได้ประกาศใช้ในภายหลัง" | s.33: a plan is issued as MoI notification or local ordinance; a local ordinance takes effect once published in the Gazette; the later plan prevails. | cpa62.pdf, s.33 (หน้า ๔๒–๔๓) | [VERIFIED-primary] |
| 1.7 | The 2562 Act takes effect 180 days after publication on 29 May 2019, i.e. about 25 Nov 2019. | "มาตรา ๒ พระราชบัญญัตินี้ให้ใช้บังคับเมื่อพ้นกําหนดหนึ่งร้อยแปดสิบวันนับแต่วันประกาศในราชกิจจานุเบกษาเป็นต้นไป" | In force 180 days after Gazette publication. | cpa62.pdf s.2 | [VERIFIED-primary] for the rule. The exact day (25 vs 26 Nov 2019) is [SECONDARY-only]; sources differ by one day. |
| 1.8 | **Most recent change to the 2556 plan:** ข้อบัญญัติกรุงเทพมหานคร เรื่อง ให้ใช้บังคับผังเมืองรวมกรุงเทพมหานคร พ.ศ. ๒๕๖๙, Gazette **เล่ม ๑๔๓ ตอนพิเศษ ๖๖ ง หน้า ๔๐–๔๔, ๑๓ มีนาคม ๒๕๖๙**. It was signed **๑๘ กุมภาพันธ์ ๒๕๖๙** by Governor ชัชชาติ สิทธิพันธุ์, issued under s.33 para 1 and **s.111 para 2** of the 2562 Act, and is in force from the day after publication (**14 Mar 2026**). Its own preamble calls it a partial amendment of the 2556 plan, not a new plan. | "โดยที่เป็นการสมควรแก้ไขเพิ่มเติมกฎกระทรวงให้ใช้บังคับผังเมืองรวมกรุงเทพมหานคร พ.ศ. ๒๕๕๖ เฉพาะบริเวณหรือเฉพาะส่วนหนึ่งส่วนใดให้เหมาะสมกับสภาพการณ์และสิ่งแวดล้อมที่เปลี่ยนแปลงไปหรือเพื่อประโยชน์สาธารณะ" … "ข้อ ๒ ข้อบัญญัติกรุงเทพมหานครนี้ให้ใช้บังคับตั้งแต่วันถัดจากวันประกาศในราชกิจจานุเบกษาเป็นต้นไป" | Whereas it is appropriate to amend the 2556 plan for certain areas or parts … Cl. 2: in force from the day after Gazette publication. | Gazette PDF mirror: https://download.asa.or.th/03media/04law/cpa/bb69-bma.pdf (the ASA page link at /cpa/mb/bb69-bma.pdf is broken; the working file is at /cpa/bb69-bma.pdf). The text layer is font-garbled, so I read rendered page images. | [VERIFIED-primary] |
| 1.9 | **What the 2569 ordinance changes:** (a) cl. 3–18 replace the factory exception sub-item (1) or (1)(ก) in the 2556 plan's cl. 9–22, 29 and 30, adding factory list no. 90 (water supply) and, in some zones, no. 76(1) (railway/electric-train rolling-stock works); (b) cl. 19 adds a new cl. 33/1 exempting state-run medical and public-health facilities from the cl. 8–32 land-use restrictions; (c) cl. 20–21 amend the factory list annex. **No FAR, OSR or residential (อาคารอยู่อาศัยรวม) rule is touched.** | e.g. new ข้อ ๓๓/๑: "การใช้ประโยชน์ที่ดินเพื่อกิจการการแพทย์และการสาธารณสุข ที่ดําเนินการโดยหน่วยงานของรัฐ หน่วยงานในกํากับของรัฐ และหน่วยงานที่ได้รับเงินอุดหนุนที่รัฐบาลจัดสรรให้ ไม่อยู่ภายใต้ข้อกําหนดการใช้ประโยชน์ที่ดินที่กําหนดไว้ในข้อ ๘ ถึงข้อ ๓๒ …" | Medical/public-health uses run by state bodies are exempt from cl. 8–32. | bb69-bma.pdf หน้า ๔๐–๔๔ | [VERIFIED-primary] |
| 1.10 | ASA's register lists **no "extension" (ขยายระยะเวลา) regulation for the 2556 Bangkok plan**. Its only later Bangkok entry is the 2569 ordinance ("1.1ก 13/3/69 … แก้ไขผังเมืองรวมกรุงเทพมหานคร 2556"). | — | — | https://asa.or.th/mr-cp/ (register dated 22 Oct 2569); https://asa.or.th/laws-and-regulations/cpa/ | [SECONDARY-only] |
| 1.11 | **4th revision status: DRAFT, in the 90-day public posting stage.** BMA's project site states the plan was approved by the Bangkok Provincial Town Planning Committee and posted from **10 Aug 2569 to 9 Nov 2569**. Objections (คำร้อง) had to be filed by 9 Nov 2569. | "ได้รับความเห็นชอบจากคณะกรรมการผังเมืองจังหวัด กรุงเทพมหานคร ให้นําแผนที่แสดงเขตและรายละเอียดของผังเมืองรวมกรุงเทพมหานครไปปิดประกาศได้ … ได้ตั้งแต่วันที่ 10 สิงหาคม 2569 จนถึงวันที่ 9 พฤศจิกายน 2569" | Approved by the provincial committee for posting; posted 10 Aug – 9 Nov 2026. | https://plan4bangkok.com/process/ (BMA project site run by the consultant Chotichinda Consultants for สำนักการวางผังและพัฒนาเมือง) | [SECONDARY-only]. BMA project site, not the Gazette; the official BMA notice PDF is linked there (Google Drive), but I did not open it. |
| 1.12 | **Conflict on the end date of the posting period.** Thansettakij reports 10 Aug – **7 Nov** 2569; plan4bangkok.com and ThaiPBS report **9 Nov** 2569. 10 Aug + 90 days = 7 Nov (if day 1 is 10 Aug) or 8 Nov. The official BMA notice (ประกาศกรุงเทพมหานคร, item 1 on plan4bangkok.com/process) settles this. | — | — | https://www.thansettakij.com/real-estate/666034 ; https://plan4bangkok.com/process/ | [SECONDARY-only] |
| 1.13 | Next steps under the 2562 Act: complaints are considered (s.30–31). Then BMA issues a ข้อบัญญัติกรุงเทพมหานคร (s.32–33); for Bangkok, Bangkok Metropolitan Council approval is required (BMA Administration Act s.97, as cited in the 2569 ordinance). It is in force only after Gazette publication (s.33). The press **expects promulgation in 2027** (one source says around Sep 2027, others say "late 2027"). | "คาดประกาศใช้ปี 2570" | Expected to be promulgated in 2027. | siamrath.co.th/quality-of-life/news/101784 ; thebetter.co.th/news/news/42794 ; thansettakij.com | [SECONDARY-only] |
| 1.14 | Contested: a network led by Sondhi Limthongkul petitioned the Governor to halt the draft (Oct 2026 reporting), and an Administrative Court suit was reported (Feb 2026). I found no report of an injunction. | — | — | mgronline.com/onlinesection/detail/9690000098240 ; siamrath.co.th/quality-of-life/news/131116 | [SECONDARY-only] |

**Latest confirmed facts:**

- The latest confirmed legal act is the 2569 BMA ordinance (Gazette 13 Mar 2026).
- The latest confirmed draft step is the 90-day posting, which ended 9 Nov 2026 (or 7 Nov).
- I found no Gazette publication of the 4th-revision ordinance up to 2 Dec 2026. Because the Gazette site blocked automated access, **confirm at ratchakitcha.soc.go.th (search "ผังเมืองรวมกรุงเทพมหานคร", 2569) before relying on this.**

**Status in three categories:**

- **Enacted:** the 2556 plan, as amended by the 2569 ordinance.
- **Draft:** the 4th revision (90-day posting completed; objections now under consideration).
- **Announced intent:** BMA and the press expect it to take effect in 2027.

**Implication for the tool:** zone codes change completely in the draft (for example, the draft's พ.5 has FAR 7; see Q2 draft comparison). Store `plan_version` alongside every zone code, and treat each plan's zone codes as a separate set.

---

## Q2. Zone codes, the zones on Sukhumvit Asok–Phrom Phong, and their FAR and OSR

### 2.1 Zone code system in the 2556 plan (cl. 7) [VERIFIED-primary, mr56-bma.pdf]

| Code | Colour (Thai) | Category | Sub-areas |
|---|---|---|---|
| ย.๑–ย.๔ | สีเหลือง | low-density residential | ย.1-1..4, ย.2-1..17, ย.3-1..70, ย.4-1..40 |
| ย.๕–ย.๗ | สีส้ม | medium-density residential | ย.5-1..37, ย.6-1..48, ย.7-1..30 |
| ย.๘–ย.๑๐ | สีน้ำตาล | high-density residential | ย.8-1..26, ย.9-1..30, ย.10-1..13 |
| พ.๑–พ.๕ | สีแดง | commercial | พ.1-1..21, พ.2-1..5, พ.3-1..43, พ.4-1..5, พ.5-1..7 |
| อ.๑, อ.๒ | สีม่วง | industrial | |
| อ.๓ | สีเม็ดมะปราง | warehouse | |
| ก.๑–ก.๓ | white with a green frame and green diagonal hatching | rural/agricultural conservation | |
| ก.๔, ก.๕ | สีเขียว | rural and agricultural | |
| ศ.๑, ศ.๒ | สีน้ำตาลอ่อน | Thai art and culture conservation | |
| ส. | สีน้ำเงิน | government institutions and utilities (ส.-1..74) | |

Purpose statements from cl. 7(3) and 7(4):

- **ย.10:** "เพื่อรองรับการอยู่อาศัยในบริเวณพื้นที่เขตเมืองชั้นในที่ต่อเนื่องกับย่านพาณิชยกรรมศูนย์กลางเมืองและเขตการให้บริการของระบบขนส่งมวลชน" (housing in the inner city next to the CBD and within mass-transit service areas).
- **พ.5:** "ศูนย์พาณิชยกรรมหลัก … ในระดับภูมิภาคเอเชียตะวันออกเฉียงใต้" (main commercial centre at Southeast Asian regional level).

### 2.2 Which zones cover Sukhumvit from Asok (Soi 21) to Phrom Phong (Soi 39)

**The working assumption ("พ.5/พ.4 along the main road, ย.x inside the sois") is only partly right.** Only the first ~200 m east of the Asok intersection is พ.5. The rest of the corridor, **on both sides of the main road and deep into the sois, is ย.10 (high-density residential, FAR 8:1).** No พ.4 touches this corridor.

| Stretch | Zone | FAR / OSR |
|---|---|---|
| North side of Sukhumvit, from the expressway to 200 m east of Asok Montri (Soi 21) | **พ.๕-๓** | 10:1 / ≥3% |
| South side of Sukhumvit, from the expressway to 200 m east of Ratchadaphisek | **พ.๕-๔** | 10:1 / ≥3% |
| North side, from 200 m east of Asok Montri to Soi 49 / Soi 55 (Thonglor); includes Soi 23, 31, 33, 39 (Phrom Phong) | **ย.๑๐-๔** | 8:1 / ≥4% |
| South side, from 200 m east of Ratchadaphisek eastward (Soi 16–24 frontage, around Benjasiri Park) | **ย.๑๐-๗** | 8:1 / ≥4% |
| Benjasiri Park (อุทยานเบญจสิริ) | **ส.-๕๔** | n/a (government/utility land) |
| Further south (beyond the strips) | ย.๑๐-๖ (west of Ratchada), ย.๙-๒๓ (east of Soi 24, south of the 200 m line), ส.-๕๐ (Benjakitti Park / Tobacco factory) | |

**Legal boundary texts** come from รายการประกอบแผนผังกําหนดการใช้ประโยชน์ที่ดินตามที่ได้จําแนกประเภทท้ายกฎกระทรวงฯ พ.ศ. ๒๕๕๖, the official list annexed to the plan per cl. 6. Mirror: http://download.asa.or.th/03media/04law/cpa/mr56-bma-blocks&roads.pdf (132 pp.). Tag: [VERIFIED-primary]. The text is an official annex, though this mirror lacks a Gazette page header.

- **พ.๕-๓:**
  - Thai: "ด้านเหนือ จดคลองแสนแสบ ฝั่งใต้ / ด้านตะวันออก จดเส้นขนานระยะ ๒๐๐ เมตร กับริมเขตทางถนนอโศกมนตรี ฟากตะวันออก มหาวิทยาลัยศรีนครินทรวิโรฒ ประสานมิตร และโรงเรียนสาธิต… / ด้านใต้ จดถนนสุขุมวิท ฟากเหนือ / ด้านตะวันตก จดทางพิเศษเฉลิมมหานคร (สายดินแดง - ท่าเรือ) ฟากตะวันออก"
  - English: N: Khlong Saen Saep; E: line 200 m parallel to the east ROW edge of Asok Montri Rd, plus Srinakharinwirot University (Prasarnmit) and its demonstration school; S: north side of Sukhumvit; W: east side of the Chaloem Maha Nakhon Expressway.
- **พ.๕-๔:**
  - Thai: "ด้านเหนือ จดถนนสุขุมวิท ฟากใต้ / ด้านตะวันออก จดเส้นขนานระยะ ๒๐๐ เมตร กับริมเขตทางถนนรัชดาภิเษก ฟากตะวันออก / ด้านใต้ จดเส้นขนานระยะ ๒๐๐ เมตร กับริมเขตทางถนนพระรามที่ ๔ ฟากเหนือ … และเส้นขนานระยะ ๒๐๐ เมตร กับริมเขตทางถนนสุขุมวิท ฟากใต้ / ด้านตะวันตก จดทางพิเศษเฉลิมมหานคร … ฟากตะวันออก"
  - English: N: south side of Sukhumvit; E: line 200 m parallel to the east ROW edge of Ratchadaphisek; S: lines 200 m from Rama IV and from Sukhumvit, among others; W: the expressway.
- **ย.๑๐-๔:**
  - Thai: "ด้านเหนือ จดคลองแสนแสบ ฝั่งใต้ / ด้านตะวันออก จดซอยสุขุมวิท ๔๙ ฟากตะวันตก ถนนสาย ข ๔๑ ฟากตะวันตกและฟากใต้ และซอยสุขุมวิท ๕๕ (ซอยทองหล่อ) ฟากตะวันตก / ด้านใต้ จดถนนสุขุมวิท ฟากเหนือ / ด้านตะวันตก จดเส้นขนานระยะ ๒๐๐ เมตร กับริมเขตทางถนนอโศกมนตรี ฟากตะวันออก มหาวิทยาลัยศรีนครินทรวิโรฒ…"
  - English: N: Khlong Saen Saep; E: Soi 49, road ข41, Soi 55 (Thonglor); S: north side of Sukhumvit; W: the 200 m line east of Asok Montri, plus SWU.
- **ย.๑๐-๗:**
  - Thai: "ด้านเหนือ จดถนนสุขุมวิท ฟากใต้ และอุทยานเบญจศิริ / ด้านตะวันออก จดซอยสุขุมวิท ๒๔ (ซอยเกษม) ฟากตะวันตก / ด้านใต้ จดเส้นขนานระยะ ๒๐๐ เมตร กับริมเขตทางถนนสุขุมวิท ฟากใต้ ซอยสุขุมวิท ๒๔ (ซอยเกษม) ฟากตะวันตก และเส้นขนานระยะ ๒๐๐ เมตร กับริมเขตทางถนนพระรามที่ ๔ … / ด้านตะวันตก จดเส้นขนานระยะ ๒๐๐ เมตร กับริมเขตทางถนนรัชดาภิเษก ฟากตะวันออก"
  - English: N: south side of Sukhumvit and Benjasiri Park; E: Soi 24 (Kasem); S: complex (200 m line from Sukhumvit, Soi 24, 200 m line from Rama IV); W: the 200 m line east of Ratchadaphisek.

**Cross-check against BMA's official GIS** [VERIFIED-primary, government dataset]:

- Layer: `GI_Platform/BMAGI_Planing/MapServer/1`, "แผนผังข้อกำหนดการใช้ประโยชน์ที่ดินตามที่ได้จำแนกประเภทท้ายกฎกระทรวงให้ใช้บังคับผังเมืองรวมกรุงเทพมหานคร พ.ศ.2556".
- I sampled points 33–165 m either side of Sukhumvit at about 0.002° longitude steps (roughly 200 m apart) from Asok to Thonglor.
- Result:
  - North side: พ.๕-๓ west of ~100.5632°E, then **ย.๑๐-๔ continuously to ~100.579°E (Thonglor)**.
  - South side: พ.๕-๔ west of ~100.5632°E, then **ย.๑๐-๗**, with ส.-๕๔ at Benjasiri Park.
  - This matches the legal "200 m east of Asok Montri / Ratchadaphisek" boundary.
- Extract saved at `/private/tmp/claude-501/-Users-sparshsunilnaik-Documents-assi/7f19daab-f215-4451-adb9-7be580647799/scratchpad/research/data/asok_phromphong_2556.geojson` (EPSG:4326; envelope 100.55–100.585E, 13.72–13.75N; 24 polygons with LUP_SUBZON, LUP_FAR, LUP_OSR).

**Discrepancy to note:** the legal text gives ย.10-7's east boundary as Soi 24 (west side), but the GIS polygon ย.10-7 also covers the south-side frontage east of Soi 24 toward Thonglor. ย.9-23's north boundary is the 200 m line from Sukhumvit, so the strip east of Soi 24 and within 200 m of Sukhumvit appears to be ย.10 in either reading. I could not fully reconcile the wording. **For plots on the south side east of Soi 24, verify with BMA (หนังสือรับรองการใช้ประโยชน์ที่ดิน / สำนักการวางผังฯ).** [UNVERIFIED reconciliation]

**Caveats:**

- **Exact soi-to-coordinate placement is approximate.** I located Soi 21, 24 and 39 from general knowledge, not survey data. The zone boundaries themselves come from the official text and GIS. [UNVERIFIED for soi positions]
- **Plots straddling a boundary.** The 200 m boundary means a plot can sit partly in พ.5 and partly in ย.10. The tool needs a polygon-intersection test, not a single point lookup.

### 2.3 FAR and OSR (2556 plan, verbatim pattern)

Every zone clause ends with this paragraph (example: ย.10, **ข้อ ๑๗ วรรคสาม**):

> "การใช้ประโยชน์ที่ดินประเภทนี้ ให้เป็นไปดังต่อไปนี้
> (๑) มีอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินไม่เกิน ๘ : ๑ ทั้งนี้ ที่ดินแปลงใดที่ได้ใช้ประโยชน์แล้ว หากมีการแบ่งแยกหรือแบ่งโอนไม่ว่าจะกี่ครั้งก็ตาม อัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินของที่ดินแปลงที่เกิดจากการแบ่งแยกหรือแบ่งโอนทั้งหมดรวมกันต้องไม่เกิน ๘ : ๑
> (๒) มีอัตราส่วนของที่ว่างต่อพื้นที่อาคารรวมไม่น้อยกว่าร้อยละสี่ แต่อัตราส่วนของที่ว่างต้องไม่ต่ำกว่าเกณฑ์ขั้นต่ำของที่ว่างอันปราศจากสิ่งปกคลุมตามกฎหมายว่าด้วยการควบคุมอาคาร ทั้งนี้ ที่ดินแปลงใดที่ได้ใช้ประโยชน์แล้ว หากมีการแบ่งแยกหรือแบ่งโอน … ต้องไม่น้อยกว่าร้อยละสี่ และให้มีพื้นที่น้ำซึมผ่านได้เพื่อปลูกต้นไม้ไม่น้อยกว่าร้อยละห้าสิบของพื้นที่ว่าง"

English:

- (1) FAR not exceeding 8:1. If a used plot is later subdivided or transferred in parts, the combined FAR of all resulting plots must still not exceed 8:1.
- (2) OSR not less than 4%, and never below the building-control minimum uncovered open space. The same subdivision rule applies. At least 50% of the open space must be permeable (water can soak through) for planting trees.

| Zone | Clause (para 3) | FAR max | OSR min (% of total floor area) | Source / tag |
|---|---|---|---|---|
| ย.๘ | ข้อ ๑๕ | ๖ : ๑ | ร้อยละห้า (5%) | mr56-bma.pdf [VERIFIED-primary] |
| ย.๙ | ข้อ ๑๖ | ๗ : ๑ | ร้อยละสี่จุดห้า (4.5%) | [VERIFIED-primary] |
| **ย.๑๐** | **ข้อ ๑๗** | **๘ : ๑** | **ร้อยละสี่ (4%)** | [VERIFIED-primary] |
| พ.๓ | ข้อ ๒๐ (applies to uses other than detached and semi-detached houses: "ที่ไม่ใช่เพื่อการอยู่อาศัยประเภทบ้านเดี่ยวและบ้านแฝด") | ๗ : ๑ | ร้อยละสี่จุดห้า (4.5%) | [VERIFIED-primary] |
| พ.๔ | ข้อ ๒๑ | ๘ : ๑ | ร้อยละสี่ (4%) | [VERIFIED-primary] |
| **พ.๕** | **ข้อ ๒๒** | **๑๐ : ๑** | **ร้อยละสาม (3%)** | [VERIFIED-primary] |

**Other zones (from the same document; values read via grep in clause order):**

- ย.1: 1:1 / 40%
- ย.2: 1.5:1 / 20%
- ย.3: 2.5:1 / 12.5%
- ย.4: 3:1 / 10%
- ย.5: 4:1 / 7.5%
- ย.6: 4.5:1 / 6.5%
- ย.7: 5:1 / 6%
- พ.1: 5:1 / 6%
- พ.2: 6:1 / 5%

Tag: [VERIFIED-primary] for ย.8–ย.10 and พ.3–พ.5. For the others I read the text but did not map each one clause by clause beyond clause order, so treat them as near-certain but re-check before use.

**BMA GIS attributes match the Gazette:** ย.10 → `LUP_FAR=8, LUP_OSR=4`; พ.5 → `10 / 3`; ย.9 → `7 / 4.5`; พ.3 → `7 / 4.5`.

### 2.4 Draft 4th revision: same corridor (DRAFT ONLY, NOT LAW)

Source: BMA ArcGIS service `Plan4BKK/ร่างผังเมืองรวมกรุงเทพมหานคร_ปิดประกาศ90วัน_20260818/MapServer/7`. The fields FAR and OSR (ร้อยละ) are as published for the 90-day posting. Tag: [VERIFIED-primary as draft data; not enacted].

| Location | Draft zone | FAR / OSR |
|---|---|---|
| Asok intersection area | **พ.8-8 (north) / พ.8-9 (south)** | 10 / 3.5% |
| Corridor east of Asok, north side | **ย.15-3** | 8 / 5% |
| Corridor east of Asok, south side | **ย.15-6, ย.15-8** | 8 / 5% |
| Elsewhere | the draft's "พ.5" means something different (e.g. พ.5-31 in Pathum Wan) | 7 / 5.5% |

So the draft keeps base FAR about the same in this corridor but **raises minimum OSR from 4% to 5% (ย.) and from 3% to 3.5% (พ.).** The draft renumbers all zones (ย.1–ย.15+, พ.1–พ.8+). Extract saved at `/private/tmp/claude-501/-Users-sparshsunilnaik-Documents-assi/7f19daab-f215-4451-adb9-7be580647799/scratchpad/research/data/draft4_90day.geojson`.

---

## Q3. Definitions of FAR and OSR, open-space rules, and FAR bonuses (2556 plan)

### 3.1 Definitions, ข้อ ๔ [VERIFIED-primary, mr56-bma.pdf หน้า ๒]

- **FAR**
  - Thai: "“อัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดิน” หมายความว่า อัตราส่วนพื้นที่อาคารรวมทุกชั้นของอาคารทุกหลังต่อพื้นที่ดินที่ใช้เป็นที่ตั้งอาคาร"
  - English: the ratio of the total floor area of all storeys of all buildings to the land area on which the buildings stand.
- **OSR**
  - Thai: "“อัตราส่วนของที่ว่างต่อพื้นที่อาคารรวม” หมายความว่า อัตราส่วนของที่ว่างอันปราศจากสิ่งปกคลุมของพื้นที่ดินที่ใช้เป็นที่ตั้งอาคารต่อพื้นที่อาคารรวมทุกชั้นของอาคารทุกหลัง"
  - English: the ratio of uncovered open space on the building plot to the **total floor area of all storeys of all buildings**.
  - **Confirmed: OSR is open space as a % of TOTAL FLOOR AREA, not of land area.**
- **Worked example (inference from the definitions):** min open space (m²) = OSR × GFA.
  - At maximum FAR in ย.10: 0.04 × 8 × land = **32% of the land** must be uncovered.
  - At maximum FAR in พ.5: 0.03 × 10 × land = **30% of the land**.
- **"Total floor area" is not defined in the plan.** What counts as floor area (e.g. whether parking is excluded) is not defined in the plan, except the cl. 54 public-parking exemption. In practice BMA applies building-control definitions. [UNVERIFIED; check with the building-control research thread]

### 3.2 Open-space quality rules [VERIFIED-primary]

- **Half must be permeable and planted.** In every zone's para (2): "และให้มีพื้นที่น้ำซึมผ่านได้เพื่อปลูกต้นไม้ไม่น้อยกว่าร้อยละห้าสิบของพื้นที่ว่าง" (at least 50% of the open space must be water-permeable area for planting trees). The plan says permeable for planting trees, not "landscaped" in general.
- **Building-control floor.** OSR open space may never be below the building-control minimum uncovered space: "ต้องไม่ต่ำกว่าเกณฑ์ขั้นต่ำของที่ว่างอันปราศจากสิ่งปกคลุมตามกฎหมายว่าด้วยการควบคุมอาคาร". The building-control minimum is reportedly 30% of plot for residential buildings under กฎกระทรวงฉบับที่ ๕๕ (พ.ศ. ๒๕๔๓) ข้อ ๓๓. [UNVERIFIED; separate law]
- **Subdivision does not reset FAR/OSR.** Both are computed across all plots resulting from subdividing an already-used plot (quoted above).
- **2 m roadside planting strip.** ข้อ ๔๐ (๑) (open space type ล.๒), as corrected by the errata: "ที่ดินซึ่งตั้งอยู่ริมถนนตามรายชื่อถนนสาธารณะที่กำหนดใน[รายการประกอบแผนผังแสดงที่โล่ง] … ให้มีที่ว่างห่างจากแนวเขตทางไม่น้อยกว่า ๒ เมตร เพื่อปลูกต้นไม้ เว้นแต่เป็นการก่อสร้างรั้ว กำแพง ป้อมยาม ป้ายชื่ออาคาร… และทางเข้าออก…" (plots on listed roads must keep a ≥2 m planted setback from the ROW).
  - **Ratchadaphisek, from Sukhumvit southwest to Rama III, is listed as ล.๒-๓๐** (http://download.asa.or.th/03media/04law/cpa/mr56-bma-openspaces.pdf). This affects พ.5-4 plots fronting Ratchada.
  - **Sukhumvit itself is not in the ล.๒ list.** [VERIFIED-primary]

### 3.3 FAR bonus measures, ข้อ ๕๐–๕๗ (หมวด ๓) [VERIFIED-primary, mr56-bma.pdf]

| Clause | Who qualifies | Bonus and limit | Thai key text |
|---|---|---|---|
| ข้อ ๕๑ | Framework for the bonuses: (1) low-income or original-resident housing; (2) public open space or park; (3) public parking near rail stations; (4) water-retention area; (5) energy-saving buildings | (framework only) | "ให้มีมาตรการเพิ่มอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดิน ในกรณีดังต่อไปนี้ …" |
| **ข้อ ๕๒** | **Residential use**, any zone, that provides below-market or low-income housing, or housing for original residents, within the project | **≤ +20% FAR**; added floor area ≤ **4×** the area provided. "Low-income" means income ≥20% below Bangkok's average monthly household income. "Below-market" means price ≥20% below the project's average price/m². Original-resident housing must be within 5 km of the original community. | "ให้มีอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินเพิ่มได้ไม่เกินร้อยละยี่สิบ โดยพื้นที่อาคารรวมที่เพิ่มขึ้นต้องไม่เกินสี่เท่าของพื้นที่ที่จัดให้เป็นที่อยู่อาศัยสำหรับผู้มีรายได้น้อย…" |
| **ข้อ ๕๓** | **Only ย.๘–ย.๑๐ and พ.๒–พ.๕, and only "อาคารสาธารณะ" (public buildings under building-control law)** that provide public open space or a park on the plot | **≤ +20%**; added floor area ≤ **5×** the public open space. Building-control mandatory open space does not count. | "…ให้มีอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินเพิ่มได้ไม่เกินร้อยละยี่สิบ โดยพื้นที่อาคารรวมที่เพิ่มขึ้นต้องไม่เกินห้าเท่าของพื้นที่โล่งเพื่อประโยชน์สาธารณะหรือสวนสาธารณะที่จัดให้มีขึ้น / พื้นที่โล่ง… ไม่รวมถึงที่ว่างอันปราศจากสิ่งปกคลุมตามที่กฎหมายว่าด้วยการควบคุมอาคารกำหนด" |
| **ข้อ ๕๔** | **"อาคารสาธารณะ" within 500 m of a mass-transit station** (or within 500 m of the named SRT stations ศูนย์วัฒนธรรมฯ, อ่อนนุช, ลาดกระบัง, หัวหมาก, บางบำหรุ, ตลิ่งชัน, อุดมสุข, แบริ่ง) that provides public parking beyond its own requirement | **≤ +20%**; added floor area ≤ **30 m² per extra parking space**. The extra parking area is excluded from FAR and OSR calculations. | "…โดยพื้นที่อาคารรวมที่เพิ่มขึ้นต้องไม่เกิน ๓๐ ตารางเมตร ต่อที่จอดรถยนต์ที่เพิ่มขึ้น ๑ คัน / พื้นที่จอดรถยนต์ที่เพิ่มขึ้นให้ได้รับการยกเว้นไม่ต้องนำมาพิจารณาอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินและอัตราส่วนของที่ว่างต่อพื้นที่อาคารรวม" |
| **ข้อ ๕๕** | **Any building** that provides on-site rainwater retention (พื้นที่รับน้ำ) | Retention of ≥ **1 m³ per 50 m² of land** gives **+5%**. More retention gives a proportional bonus, **capped at +20%**. | "…ที่กักเก็บน้ำได้ในสัดส่วนไม่น้อยกว่า ๑ ลูกบาศก์เมตร ต่อพื้นที่ดิน ๕๐ ตารางเมตร ให้มีอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินเพิ่มได้ไม่เกินร้อยละห้า ถ้าสามารถกักเก็บน้ำได้มากกว่า ๑ ลูกบาศก์เมตร ให้มีอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินเพิ่มได้ตามสัดส่วน แต่ทั้งนี้ต้องไม่เกินร้อยละยี่สิบ" |
| **ข้อ ๕๖** | **Any building** certified for energy conservation by มูลนิธิอาคารเขียวไทย (Thai Green Building Institute) or another body approved by the Town Planning Committee | Level 1 **+5%**, level 2 **+10%**, level 3 **+15%**, level 4 **+20%**. Buildings subject to energy-conservation design law must also meet the envelope heat-transfer standards. | "(๑) … ระดับที่หนึ่ง … ไม่เกินร้อยละห้า (๒) … ระดับที่สอง … ไม่เกินร้อยละสิบ (๓) … ระดับที่สาม … ไม่เกินร้อยละสิบห้า (๔) … ระดับที่สี่ … ไม่เกินร้อยละยี่สิบ" |
| **ข้อ ๕๗** | Overall cap | **All bonuses under cl. 51–56 combined: ≤ +20% of FAR.** | "การเพิ่มอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินตามข้อ ๕๑ ถึงข้อ ๕๖ ให้มีอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินรวมกันเพิ่มได้ไม่เกินร้อยละยี่สิบ" |

**Interpretation for condos:**

- **Bonus ceilings.** "+20%" is read as 20% of the base FAR: ย.10 8 → max 9.6; พ.5 10 → max 12. The text says "อัตราส่วน… เพิ่มได้ไม่เกินร้อยละยี่สิบ" (the ratio may be increased by not more than 20%), and the common reading is ×1.2. [SECONDARY-only / interpretation; confirm with BMA practice]
- **Cl. 53 and 54 are limited to "อาคารสาธารณะ".** Under building-control law that normally means assembly-type buildings, so a pure condominium likely does **not** qualify; mixed-use projects might qualify. [UNVERIFIED; check the definition of อาคารสาธารณะ in กฎกระทรวงฉบับที่ ๕๕ (พ.ศ. ๒๕๔๓) and BMA practice]
- **Bonuses that do apply to condos:** cl. 52 (affordable housing), cl. 55 (rainwater retention) and cl. 56 (green building).

---

## Q4. Use restrictions on condominiums (อาคารอยู่อาศัยรวม) and large buildings

### 4.1 Corridor zones (ย.๑๐, พ.๕; also ย.๘, ย.๙, พ.๔): no condo restriction in the plan [VERIFIED-primary]

I searched the full prohibited-use lists of ข้อ ๑๕ (ย.8), ๑๖ (ย.9), ๑๗ (ย.10), ๒๑ (พ.4) and ๒๒ (พ.5).

- **None of them restricts "อาคารอยู่อาศัยรวม" (residential condominium buildings).** The 2556 plan has no "อาคารขนาดใหญ่ / อาคารขนาดใหญ่พิเศษ" condition at all; it uses floor-area thresholds on อาคารอยู่อาศัยรวม instead.
- So in this corridor, **the city plan does not limit condo size or require a minimum road width.** The only plan-level limits are FAR, OSR, the bonuses, and the ล.2 setback.
- **Road-width and frontage limits for large or high-rise buildings come from building-control law**, not from the city plan. Examples:
  - กฎกระทรวงฉบับที่ ๓๓ (พ.ศ. ๒๕๓๕): high-rise/special-large building needs a ≥12 m side frontage on a public road ≥10 m wide.
  - ข้อบัญญัติกรุงเทพมหานคร เรื่อง ควบคุมอาคาร พ.ศ. ๒๕๔๔: large-building frontage and road-width tiers, e.g. ≥18 m road for >30,000 m².
  - กฎกระทรวงฉบับที่ ๕๕ (พ.ศ. ๒๕๔๓): height ≤ 2× distance to the opposite road edge.
  - **All of these are [UNVERIFIED]. Not checked in this task; they need a separate building-control research pass.**

Other ย.10 and พ.5 restrictions that matter to mixed-use condo projects (ข้อ ๑๗ วรรคสอง / ข้อ ๒๒ วรรคสอง) [VERIFIED-primary]:

| Use | ย.๑๐ (ข้อ ๑๗) | พ.๕ (ข้อ ๒๒) |
|---|---|---|
| Hotel >80 rooms (item ๘) | prohibited unless on a public road ≥12 m ROW or within 500 m of a mass-transit station | same |
| Commerce >5,000 m² operating area (item ๙) | prohibited, except 5,000–10,000 m² on a ≥12 m road or within 500 m of a station, and >10,000 m² on a ≥16 m road or within 500 m of a station | commerce >10,000 m² prohibited unless on a ≥16 m road or within 500 m of a station |
| Office >10,000 m² (item ๑๐) | prohibited unless on a ≥12 m road or within 500 m of a station | same |
| Workers' temporary housing (item ๒๙) | allowed only on the construction site or within 200 m of it | same |

### 4.2 Zones that do restrict condos in the 2556 plan (for completeness; NOT the corridor) [VERIFIED-primary, mr56-bma.pdf]

| Zone (clause, item) | Thai text (key part) | English |
|---|---|---|
| ย.๓ (ข้อ ๑๐ (๑๑)) | "การอยู่อาศัยประเภทอาคารอยู่อาศัยรวมที่มีพื้นที่อาคารรวมเกิน ๑,๐๐๐ ตารางเมตร เว้นแต่การอยู่อาศัยที่มีพื้นที่อาคารรวมเกิน ๑,๐๐๐ ตารางเมตร แต่ไม่เกิน ๑๐,๐๐๐ ตารางเมตร ที่ตั้งอยู่ริมถนนสาธารณะที่มีขนาดเขตทางไม่น้อยกว่า ๓๐ เมตร หรือตั้งอยู่ภายในระยะ ๕๐๐ เมตร จากบริเวณโดยรอบสถานีรถไฟฟ้าขนส่งมวลชน" | Condo >1,000 m² prohibited, except 1,000–10,000 m² on a ≥30 m road or within 500 m of a station. |
| ย.๔ (ข้อ ๑๑ (๑๑)) | "…เกิน ๒,๐๐๐ ตารางเมตร เว้นแต่ (ก) … เกิน ๒,๐๐๐ ตารางเมตร แต่ไม่เกิน ๑๐,๐๐๐ ตารางเมตร ที่ตั้งอยู่ริมถนนสาธารณะที่มีขนาดเขตทางไม่น้อยกว่า ๑๐ เมตร หรือ… ๕๐๐ เมตร… (ข) … กรุงเทพมหานคร การเคหะแห่งชาติ หรือสถาบันพัฒนาองค์กรชุมชน … สำหรับผู้มีรายได้น้อย" | Condo >2,000 m² prohibited, except (a) 2,000–10,000 m² on a ≥10 m road or within 500 m of a station, or (b) low-income housing by BMA, NHA or CODI. |
| ย.๕ (ข้อ ๑๒ (๑๑)) | "…เกิน ๑๐,๐๐๐ ตารางเมตร เว้นแต่ (ก) … ริมถนนสาธารณะที่มีขนาดเขตทางไม่น้อยกว่า ๓๐ เมตร หรือ… ๕๐๐ เมตร… (ข) [BMA/NHA/CODI low-income]" | Condo >10,000 m² prohibited, except on a ≥30 m road or within 500 m of a station, or low-income public housing. |
| ย.๖ (ข้อ ๑๓ (๑๑)) | same as ย.5 (≥30 m road / 500 m from station / public low-income housing) | Same as ย.5. |
| ย.๗ (ข้อ ๑๔ (๑๑)) | "…เกิน ๑๐,๐๐๐ ตารางเมตร เว้นแต่ที่ตั้งอยู่ริมถนนสาธารณะที่มีขนาดเขตทางไม่น้อยกว่า ๓๐ เมตร หรือ… ๕๐๐ เมตร…" | Condo >10,000 m² prohibited, except on a ≥30 m road or within 500 m of a station. |
| พ.๑ (ข้อ ๑๘ (๙)) | "การอยู่อาศัยประเภทอาคารอยู่อาศัยรวมที่มีพื้นที่อาคารรวมเกิน ๕,๐๐๐ ตารางเมตร" (no exception) | Condo >5,000 m² prohibited outright. |
| พ.๒ (ข้อ ๑๙ (๙)) and **พ.๓ (ข้อ ๒๐ (๙))** | "…เกิน ๕,๐๐๐ ตารางเมตร เว้นแต่ (ก) … เกิน ๕,๐๐๐ … แต่ไม่เกิน ๑๐,๐๐๐ ตารางเมตร ที่ตั้งอยู่ริมถนนสาธารณะที่มีขนาดเขตทางไม่น้อยกว่า ๑๖ เมตร หรือ… ๕๐๐ เมตร… (ข) … เกิน ๑๐,๐๐๐ ตารางเมตร ที่ตั้งอยู่ริมถนนสาธารณะที่มีขนาดเขตทางไม่น้อยกว่า ๓๐ เมตร หรือ… ๕๐๐ เมตร…" | Condo >5,000 m² prohibited, except 5,000–10,000 m² on a ≥16 m road (or within 500 m of a station), and >10,000 m² on a ≥30 m road (or within 500 m of a station). |
| ย.๑, ย.๒, ก.-zones, ศ.-zones | condos prohibited or limited (e.g. ย.2: ≤1,000 m²) | Not relevant to this corridor; text available in the same PDF. |

### 4.3 How "fronting a road of width X" is defined, ข้อ ๓๖ (as corrected by the errata) [VERIFIED-primary]

Cl. 36 applies whenever a zone grants an exception for "ตั้งอยู่ริมถนนสาธารณะ…" (located on a public road).

| Road ROW class | Min plot side on that road | Road must connect to another public road with ROW (one end / other end) | Max distance of plot from the road's ROW edge |
|---|---|---|---|
| ≥10 m (cl. 36(1)) | 12 m | ≥10 m / ≥8 m | 200 m |
| ≥12 m (cl. 36(2)) | 12 m | ≥12 m / ≥8 m | 200 m |
| ≥16 m (cl. 36(3)) | 16 m | ≥16 m / ≥12 m | 300 m |
| ≥30 m (cl. 36(4)) | 30 m | ≥30 m / ≥16 m | 500 m |

Thai text of cl. 36(1): "ถนนสาธารณะที่มีขนาดเขตทางไม่น้อยกว่า ๑๐ เมตร การใช้ประโยชน์ที่ดินต้องเป็นกรณีที่ตั้งอยู่บนที่ดินแปลงใดแปลงหนึ่งซึ่งมีด้านใดด้านหนึ่งกว้างไม่น้อยกว่า ๑๒ เมตร ติดถนนสาธารณะซึ่งใช้เป็นทางเข้าออกที่มีขนาดเขตทางไม่น้อยกว่า ๑๐ เมตร ยาวต่อเนื่องกันโดยตลอดจนไปเชื่อมต่อกับถนนสาธารณะอื่น โดยด้านหนึ่งต้องมีขนาดเขตทางไม่น้อยกว่า ๑๐ เมตร และอีกด้านหนึ่งต้องมีขนาดเขตทางไม่น้อยกว่า ๘ เมตร และที่ดินแปลงนั้นตั้งอยู่ในระยะไม่เกิน ๒๐๐ เมตร จากริมเขตทางนั้น"

Further rules:

- **Planned roads count.** Planned roads ("ถนนสาย ก / สาย ข ที่เป็นถนนเดิมขยาย") count, using their planned ROW line.
- **Station distance.** Cl. 37 measures the 500 m from the station **platform edge**: "ให้วัดระยะจากแนวเขตชานชาลาสถานีรถไฟฟ้าขนส่งมวลชน" (measure from the mass-transit station platform boundary).
- **Official road-width lists for this corridor** (รายการประกอบแผนผัง, section 13–14):
  - **ถนนสุขุมวิท** is listed as ≥30 m (item ๗๕ of the ≥30 m list).
  - **ซอยสุขุมวิท ๒๑ (ถนนอโศกมนตรี)** and **ซอยสุขุมวิท ๓๙ (ซอยพร้อมพงษ์)** are in the **16.00–29.99 m** list.
  - [VERIFIED-primary, mr56-bma-blocks&roads.pdf]

---

## Q5. Official GIS and map data

| Resource | URL | Format / notes | Tag |
|---|---|---|---|
| BMA City Planning ArcGIS REST, **2556 land-use plan (in force)** | `https://cpudgiapp.bangkok.go.th/arcgis/rest/services/GI_Platform/BMAGI_Planing/MapServer/1` | Polygon layer with fields LUP_ZONE, LUP_SUBZON, LUP_FAR, LUP_OSR, LUP_DEST, LUP_COLOUR, LAW_URL, TABLE_URL. Native SR EPSG:32647. Query capability supports **`f=geojson`** with `outSR=4326`; maxRecordCount 1000. Example: `.../MapServer/1/query?geometry=100.555,13.725,100.575,13.745&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&outFields=*&f=geojson`. Same service: open-space, transport and utilities layers 3–12; **layer 2 = BMA building-control ordinance zones (ข้อบัญญัติควบคุมการก่อสร้างอาคาร)**. | [VERIFIED-primary] (queried 2 Dec 2026) |
| Same, 2024 rebuild | `https://cpudgiapp.bangkok.go.th/arcgis/rest/services/GI_Platform/BMAGI_Planing_2024/MapServer/1` | Identical attributes in the corridor (described as built in BMA's 2561 GIS project). | [VERIFIED-primary] |
| **Draft 4th revision (90-day posting)** | `https://cpudgiapp.bangkok.go.th/arcgis/rest/services/Plan4BKK/ร่างผังเมืองรวมกรุงเทพมหานคร_ปิดประกาศ90วัน_20260818/MapServer` (layer 7 = land use; fields BLOCK_CODE, FAR, OSR, ข้อกำหนด) | 100 layers, including water plan and conservation areas. Also `Plan4BKK/Comprehensiveplan4_15day` and `Plan4BKK/ร่างฉบับความเห็นกรมโยธาฯ` (Map and FeatureServer). | [VERIFIED-primary as draft] |
| Services directory (all folders) | `https://cpudgiapp.bangkok.go.th/arcgis/rest/services?f=json` | Also: `BMACPUDCDC/การใช้ประโยชน์ที่ดินระดับ1` (existing land use, not zoning), `ROAD/ROAD_BMA`, `EXTERNAL/BUILDING`. | [VERIFIED-primary] |
| Gazette land-use map, 2556 (A0 PDF) | http://download.asa.or.th/03media/04law/cpa/mr56-bma-landuse.pdf | Single-page A0 raster/vector PDF (3.4 MB), ASA mirror of the plan's annex map. | [VERIFIED-primary mirror] |
| Gazette annex: block boundaries and road-width lists | http://download.asa.or.th/03media/04law/cpa/mr56-bma-blocks&roads.pdf | Legal boundary descriptions of every sub-zone. | [VERIFIED-primary mirror] |
| Open-space map and list; transport; utilities | …/mr56-bma-openspaces.pdf ; …/mr56-bma-projectroads.pdf ; …/mr56-bma-infra.pdf (same ASA folder) | | [VERIFIED-primary mirror] |
| Draft 4th revision PDFs (maps, regulations, lists) | https://plan4bangkok.com/process/ (Google Drive links, items 1–21+); https://plan4bangkok.com/download/ | PDF only; no shapefile is offered there. | [SECONDARY-only] |
| data.go.th dataset "BDCTL_POLYGON" (BMA building-control zones, points to cpudgiapp MapServer) | https://dev.data.go.th/en/dataset/bdctl_polygon | Seen only in a search snippet; the site blocked my fetch. | [SECONDARY-only] |

**Licensing:**

- **No licence or terms of use were visible** on the ArcGIS REST endpoints.
- The "copyright" text on the services was not checked, and the public REST service is not a declared open-data release.
- **Before shipping the tool, get written confirmation from BMA (สำนักการวางผังและพัฒนาเมือง) or find the data.go.th licence.** Alternatively, cache with attribution and show a disclaimer that the Gazette map prevails. [UNVERIFIED]

---

## Conflicts and open issues

1. **End date of the 90-day posting: 9 Nov 2569 or 7 Nov 2569.** plan4bangkok.com and ThaiPBS say 9 Nov; Thansettakij says 7 Nov.
2. **Exact boundary of ย.10-7 vs the zone of the south-side strip east of Soi 24.** The legal text is ambiguous; the GIS says ย.10-7. The rules are the same either way, but confirm.
3. **The 2558 amendment's text (removal of the 5-year expiry) was not read in primary form.** The outcome is nonetheless proven primary by the 2569 ordinance's reliance on s.111 para 2, which applies only to plans still in force on the eve of the 2562 Act.
4. **ASA's page link for the 2569 ordinance is broken.** It points to `/cpa/mb/bb69-bma.pdf` (NoSuchKey); the working file is `/cpa/bb69-bma.pdf`.
5. **Whether condos count as "อาคารสาธารณะ" for the cl. 53 and 54 bonuses**, and how BMA computes "+20%" (×1.2 of base FAR). [UNVERIFIED]
6. **Building-control law (road width, frontage, height, setbacks, 30% open space, parking)** is out of scope here but is the real binding limit for condos in ย.10/พ.5. It needs separate research.
7. **The Gazette (ratchakitcha) and BMA websites blocked automated access (HTTP 403).** Every Gazette citation above is from a verbatim mirror and should be spot-checked in a browser.

## Main source URLs

- 2556 plan text and errata (Gazette mirror): http://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf
- 2556 annex, blocks and roads: http://download.asa.or.th/03media/04law/cpa/mr56-bma-blocks&roads.pdf
- 2556 open spaces: http://download.asa.or.th/03media/04law/cpa/mr56-bma-openspaces.pdf
- 2556 land-use map: http://download.asa.or.th/03media/04law/cpa/mr56-bma-landuse.pdf
- BMA ordinance 2569 amending the 2556 plan (Gazette 143/พิเศษ 66 ง/40): https://download.asa.or.th/03media/04law/cpa/bb69-bma.pdf
- Town Planning Act 2562 (Gazette 136/71ก/27): http://download.asa.or.th/03media/04law/cpa/cpa62.pdf
- ASA register: https://asa.or.th/mr-cp/ ; https://asa.or.th/laws-and-regulations/cpa/
- BMA project site, 4th revision: https://plan4bangkok.com/process/
- BMA GIS: https://cpudgiapp.bangkok.go.th/arcgis/rest/services
- News: https://www.thansettakij.com/real-estate/666034 ; https://policywatch.thaipbs.or.th/article/agriculture-68 ; https://siamrath.co.th/quality-of-life/news/101784 ; https://www.thebetter.co.th/news/news/42794 ; https://mgronline.com/onlinesection/detail/9690000098240

---

## Follow-ups

Research date: 2 Dec 2026.

### F1. A plot that lies in two zones (e.g. part พ.5-3 at FAR 10, part ย.10-4 at FAR 8)

**There is no explicit split-zone rule in the plan or the Act.**

- **The 2556 plan has no clause on this** [VERIFIED-primary, negative finding].
  - I searched the full text of mr56-bma.pdf (cl. 1–60 and the errata) for "คาบเกี่ยว", "หลายประเภท", "สองประเภท", "แปลงเดียว" and "แปลงเดียวกัน". There were no hits.
  - The definitions in ข้อ ๔ compute FAR and OSR over "พื้นที่ดินที่ใช้เป็นที่ตั้งอาคาร" (the land on which the building stands). They do not say what happens when that land crosses a zone line.
  - The only related rule is the subdivision anti-avoidance sentence in each zone clause (FAR/OSR computed over all plots resulting from "แบ่งแยกหรือแบ่งโอน"). It does not address split zoning.
- **The Town Planning Act 2562 is also silent** [VERIFIED-primary for the sections read; UNVERIFIED that no other section addresses it]. Neither s.22 nor s.33–35 nor s.111 addresses it, and I did not read the Act end to end for this point.
- **The 2569 BMA ordinance is silent on it** [VERIFIED-primary].
- **The only guidance found is secondary.** A practitioner blog says each part is assessed under its own zone, citing "คู่มือผังเมืองรวมกรุงเทพมหานคร" (BMA's plan handbook):
  - Thai: "ให้พิจารณาการใช้ประโยชน์ที่ดินและพื้นที่แยกตามประเภทที่ได้ระบุไว้ในข้อกำหนดแผนผังการใช้ประโยชน์ที่ดิน … เท่ากับว่าที่ดินฝั่งนึงสร้างอาคารได้ขนาดใหญ่กว่าอีกฝั่งนึง เพราะอยู่ในเขตพื้นที่สีผังเมืองต่างกัน"
  - English: assess the land use and area separately by zone; in effect one side can carry a larger building than the other.
  - Source: post "ถ้าที่ดินโดนผังเมือง 2 สี จะสร้างอาคารได้ตามข้อกำหนดผังเมืองใด?" (8 Apr 2021), https://litestyletooktee.wordpress.com/tag/far/ [SECONDARY-only].
  - It does not settle whether the per-part floor areas may be pooled into one building (area-weighted FAR) or must stay physically within each part.
- **The primary guidance could not be retrieved.**
  - The BMA handbook (http://3d-cpd.bangkok.go.th/bmaall/BangkokMasterPlan.pdf) failed TLS / empty reply.
  - The DPT webboard thread (https://info.dpt.go.th/app-service/wan/webboard/showdetail_id3.asp?id=2600) timed out.
  - Both should be retried in a browser. [UNVERIFIED]
- **Recommendation for the tool.** Compute each zone's portion separately: allowed GFA = Σ(area_i × FAR_i) and required open space = Σ OSR_i × GFA_i. Label any pooled, area-weighted figure as an assumption to confirm with BMA (a หนังสือรับรองการใช้ประโยชน์ที่ดิน / pre-consultation with สำนักการวางผังและพัฒนาเมือง). Check use rules (e.g. hotel or commerce limits) per part. [UNVERIFIED practice]

### F2. Which governs, the legal map or the BMA GIS?

1. **Legal hierarchy** [VERIFIED-primary].
   - ข้อ ๖ ties land use to "แผนผังกำหนดการใช้ประโยชน์ที่ดินตามที่ได้จำแนกประเภท … และรายการประกอบแผนผังท้ายกฎกระทรวงนี้" (the annexed maps and the annexed lists).
   - The annex map is printed at **"มาตราส่วน ๑ : ๗๕,๐๐๐"** on a single A0 sheet, with a UTM grid. It is signed by the Director of the City Planning Dept. (นายเกรียงพล พัฒนรัฐ) and the Governor (ม.ร.ว.สุขุมพันธุ์ บริพัตร), and titled "ผังเมืองรวมกรุงเทพมหานคร (ปรับปรุงครั้งที่ ๓)".
   - I read the scale from the scanned map (ASA mirror http://download.asa.or.th/03media/04law/cpa/mr56-bma-landuse.pdf: a 6744×4768 px JPEG at 144 ppi, so 1 px ≈ 13 m on the ground).
   - At 1:75,000, a 0.5 mm drawn line is about 37 m wide. The precise boundaries therefore come from the **written boundary descriptions** in the รายการประกอบแผนผัง (e.g. "เส้นขนานระยะ ๒๐๐ เมตร กับริมเขตทางถนนอโศกมนตรี ฟากตะวันออก"), not from the map graphic.
   - Neither the plan nor the Act states an explicit precedence rule between map and text. [UNVERIFIED]
2. **BMA GIS metadata** (queried 2 Dec 2026) [VERIFIED-primary].
   - `GI_Platform/BMAGI_Planing/MapServer`:
     - serviceDescription "" , description "" , copyrightText "" ; mapName "กฎหมายผังเมือง".
     - Layer 1: description "แผนผังข้อกำหนดการใช้ประโยชน์ที่ดินตามที่ได้จำแนกประเภทท้ายกฎกระทรวงให้ใช้บังครับผังเมืองรวมกรุงเทพมหานคร พ.ศ.2556"; copyrightText "สำนักผังเมืองกรุงเทพมหานคร"; hasMetadata false.
   - `GI_Platform/BMAGI_Planing_2024/MapServer/1`: description "จัดทำในโครงการพัฒนาระบบการให้บริการข้อมูลภูมิสารสนเทศกลาง และระบบภูมิสารสนเทศเพื่อการผังเมืองของกรุงเทพมหานคร พ.ศ. 2561"; copyrightText "สำนักการวางผังและพัฒนาเมือง กรุงเทพมหานคร"; hasMetadata false.
   - Draft service (Plan4BKK 90-day): description and copyright empty.
   - **None of these carries a disclaimer, an accuracy statement, a digitising scale or a licence.**
   - I could not inspect the BMA GIS web portal or viewer for a disclaimer: cpudgiapp.bangkok.go.th root returned no page; bmaplanning and webportal returned 403.
   - The secondary blog above notes that online zoning maps are for preliminary checking only and advises verifying parcels with the Land Department [SECONDARY-only].
3. **Practical accuracy check** [VERIFIED-primary, my own test]. On Sukhumvit, the GIS พ.5/ย.10 boundary sits about 200 m east of Asok Montri / Ratchadaphisek, consistent with the legal text. Positional accuracy is otherwise unknown.
4. **Recommendation for the tool.**
   - Show zone results with "reference only; the Gazette annex text and map prevail".
   - Flag any plot within roughly 40–50 m of a zone edge (about the legal map's line-width tolerance, my estimate) as "boundary: confirm with BMA".

### F3. Road width (ขนาดเขตทาง)

1. **Definition.**
   - **The 2556 plan does not define "ขนาดเขตทาง" or "เขตทาง"** [VERIFIED-primary, negative finding]. ข้อ ๔ defines only การใช้ประโยชน์ที่ดิน, พื้นที่ประกอบการ, การประกอบพาณิชยกรรม, FAR, OSR, สถานที่เก็บสินค้า, ศูนย์ประชุม…, ตลาด, ป้าย, โรงงาน…เกษตร and พื้นที่รับน้ำ.
   - The plan consistently measures from "ริมเขตทาง" (the edge of the right-of-way), e.g. ข้อ ๓๖ "ตั้งอยู่ในระยะไม่เกิน ๒๐๐ เมตร จากริมเขตทางนั้น" and ข้อ ๔๐(๑) "ห่างจากแนวเขตทาง". This indicates the legal right-of-way, including footpaths and verges, not the carriageway [interpretation; UNVERIFIED that BMA applies it identically].
   - BMA's own road data distinguishes "ความกว้างเขตถนน" (ROW width, ROAD_WIDTH) from "ความกว้างผิวจราจร" (carriageway width, SURFACE_WIDTH) [VERIFIED-primary].
   - The definition in building-control law (กฎกระทรวงฉบับที่ ๕๕ / BMA building ordinance 2544) was not checked [UNVERIFIED].
2. **How the plan's road list gives widths** [VERIFIED-primary, mr56-bma-blocks&roads.pdf]. Widths are given as classes, not exact figures:
   - "๑๑. รายชื่อถนนสาธารณะที่มีขนาดเขตทางกว้างตั้งแต่ ๑๐.๐๐ เมตร ถึง ๑๑.๙๙ เมตร"
   - "๑๒. … ตั้งแต่ ๑๒.๐๐ เมตร ถึง ๑๕.๙๙ เมตร"
   - "๑๓. … ตั้งแต่ ๑๖.๐๐ เมตร ถึง ๒๙.๙๙ เมตร"
   - "๑๔. … ตั้งแต่ ๓๐.๐๐ เมตร"
   - Separately, the transport-projects annex gives exact planned ROWs for road types ก 12 m, ข 16 m, ค 20 m, ง 30 m, จ 40 m, ฉ 50 m, ช 60 m (http://download.asa.or.th/03media/04law/cpa/mr56-bma-projectroads.pdf).
   - In the corridor, **ซอยสุขุมวิท ๓๙ (ซอยพร้อมพงษ์) is "ถนนสาย ข ๓๘ เป็นถนนเดิมกำหนดให้ขยายเขตทาง"**, an existing road to be widened to a 16 m ROW, running from Phetchaburi to Sukhumvit (about 2,000 m). Under ข้อ ๓๖ (last para) its planned ROW line is used as the road boundary for setbacks under building-control law [VERIFIED-primary].
3. **Roads not in the list** [VERIFIED-primary, text; practice UNVERIFIED].
   - The 9 Oct 2556 errata changed ข้อ ๓๖ para 1 to read "ในกรณีที่ตั้งอยู่ริมถนนสาธารณะที่มีขนาดเขตทางตาม (๑) (๒) (๓) และ (๔) หรือริมถนนสาธารณะตามที่กำหนดในรายการประกอบแผนผัง…". So a road qualifies **either** by its actual ROW width **or** by being listed.
   - Neither the plan nor the Act says how the actual width is proven. In permitting practice it is taken from the cadastral / land-title road boundary or from a ROW certification by the district office or สำนักการโยธา [UNVERIFIED].
4. **BMA public data on ROW widths** [VERIFIED-primary].
   - Source: `https://cpudgiapp.bangkok.go.th/arcgis/rest/services/ROAD/ROAD_BMA/MapServer`, with layers 0 "ถนน สำนักการโยธา", 1 "ถนน สำนักงานเขต" and 2 "ถนน หน่วยงานอื่น".
   - Fields: ROAD_WIDTH "ความกว้างเขตถนน (ม.)", SURFACE_WIDTH, PAVEMENT_LEFT/RIGHT, ROAD_START/END. GeoJSON queries work. No licence or disclaimer is shown.
   - Corridor samples:
     - ถนนสุขุมวิท (rail line to Soi 52): ROAD_WIDTH 31.0, surface 22.1, footpaths 4.4 + 4.4.
     - ถนนรัชดาภิเษก (to Sukhumvit): 40.0.
     - ถนนสุขุมวิท 39 (ซอยพร้อมพงษ์), segment คลองแสนแสบ–ถนนเพชรบุรี only: 18.4.
     - สุขุมวิท 23: 12.0.
     - สุขุมวิท 31: 12.5.
     - ซอยสุขุมวิท 24: 11.0.
     - สุขุมวิท 33: 9.5.
   - **Conflict:** "ถนนสุขุมวิท 21 (อโศก)" (Sukhumvit to Khlong Saen Saep) shows ROAD_WIDTH 13.5 = SURFACE_WIDTH 13.5 with footpaths 0. The plan's annex lists Soi 21 (ถนนอโศกมนตรี) in the 16.00–29.99 m class. The BMA dataset has evident quality issues: some rows have ROAD_WIDTH < SURFACE_WIDTH (e.g. Soi 25: 5.0 vs 7.0; Soi 19: 12.5 vs 21.0) and some ROAD_WIDTH values are null.
   - **Recommendation:** treat the plan's listed class as legally decisive for listed roads, treat the BMA ROAD_WIDTH value as indicative only for unlisted sois, and always surface "verify ROW from land title / district office". [interpretation; UNVERIFIED]
