/**
 * Citations — single source of truth for every legal reference the engine shows.
 * Thai text is quoted from docs/research-notes/A_city_plan.md and B_building_control.md (research
 * date 2 Dec 2026), with RESEARCH.md §12 superseding where they differ (MR33/MR50 now VERIFIED_PRIMARY
 * from the Office of the Council of State consolidation).
 */
import type { Citation } from '../../contracts/engine';

const URL_PLAN = 'http://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf';
const URL_MR55 =
  'https://data.yotathai.org/legacy/uploads/2/8/0/3/28039899/%E0%B8%81%E0%B8%8E%E0%B8%81%E0%B8%A3%E0%B8%B0%E0%B8%97%E0%B8%A3%E0%B8%A7%E0%B8%87%E0%B8%89%E0%B8%9A%E0%B8%B1%E0%B8%9A%E0%B8%97%E0%B8%B5%E0%B9%88_55.pdf';
const URL_MR33 = 'https://www.ocs.go.th/searchlaw/law-index/item/13926';
const URL_BMA = 'https://download.asa.or.th/03media/04law/cba/bb/bb44-03.pdf';
const URL_EIA = 'https://www.onep.go.th/wp-content/uploads/2024/11/eiathailand2567.pdf';

const PLAN = 'กฎกระทรวงให้ใช้บังคับผังเมืองรวมกรุงเทพมหานคร พ.ศ. 2556';
const PLAN_EN = 'Ministerial Regulation enforcing the Bangkok Comprehensive Plan B.E. 2556 (RG 130/41ก, 16 May 2013)';
const MR55 = 'กฎกระทรวงฉบับที่ 55 (พ.ศ. 2543)';
const MR55_EN = 'Ministerial Regulation No. 55 (B.E. 2543) under the Building Control Act B.E. 2522';
const MR33 = 'กฎกระทรวงฉบับที่ 33 (พ.ศ. 2535) แก้ไขโดยกฎกระทรวงฉบับที่ 50 (พ.ศ. 2540)';
const MR33_EN = 'Ministerial Regulation No. 33 (B.E. 2535) as amended by No. 50 (B.E. 2540) — OCS consolidation';
const BMA = 'ข้อบัญญัติกรุงเทพมหานคร เรื่อง ควบคุมอาคาร พ.ศ. 2544';
const BMA_EN = 'Bangkok Building Control Ordinance B.E. 2544';

export const CITATIONS = {
  plan_def_far_osr: {
    instrument: PLAN,
    instrumentEn: PLAN_EN,
    clause: 'ข้อ 4',
    url: URL_PLAN,
    thai: '“อัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดิน” หมายความว่า อัตราส่วนพื้นที่อาคารรวมทุกชั้นของอาคารทุกหลังต่อพื้นที่ดินที่ใช้เป็นที่ตั้งอาคาร … “อัตราส่วนของที่ว่างต่อพื้นที่อาคารรวม” หมายความว่า อัตราส่วนของที่ว่างอันปราศจากสิ่งปกคลุมของพื้นที่ดินที่ใช้เป็นที่ตั้งอาคารต่อพื้นที่อาคารรวมทุกชั้นของอาคารทุกหลัง',
    english:
      'FAR = total floor area of all storeys of all buildings ÷ site area. OSR = uncovered open space on the site ÷ total floor area of all storeys of all buildings.',
    confidence: 'VERIFIED_PRIMARY',
  },
  plan_y10_far_osr: {
    instrument: PLAN,
    instrumentEn: PLAN_EN,
    clause: 'ข้อ 17 วรรคสาม (1)–(2)',
    url: URL_PLAN,
    thai: '(๑) มีอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินไม่เกิน ๘ : ๑ … (๒) มีอัตราส่วนของที่ว่างต่อพื้นที่อาคารรวมไม่น้อยกว่าร้อยละสี่ แต่อัตราส่วนของที่ว่างต้องไม่ต่ำกว่าเกณฑ์ขั้นต่ำของที่ว่างอันปราศจากสิ่งปกคลุมตามกฎหมายว่าด้วยการควบคุมอาคาร … และให้มีพื้นที่น้ำซึมผ่านได้เพื่อปลูกต้นไม้ไม่น้อยกว่าร้อยละห้าสิบของพื้นที่ว่าง',
    english:
      'Zone ย.10: FAR ≤ 8:1; OSR ≥ 4 % of total floor area and never below the building-control minimum uncovered open space; at least 50 % of the open space must be permeable for planting trees.',
    confidence: 'VERIFIED_PRIMARY',
  },
  plan_y10_use: {
    instrument: PLAN,
    instrumentEn: PLAN_EN,
    clause: 'ข้อ 17 วรรคสอง (8), (10)',
    url: URL_PLAN,
    thai: 'โรงแรมที่มีห้องพักเกิน ๘๐ ห้อง … สำนักงานที่มีพื้นที่อาคารรวมเกิน ๑๐,๐๐๐ ตารางเมตร เว้นแต่ที่ตั้งอยู่ริมถนนสาธารณะที่มีขนาดเขตทางไม่น้อยกว่า ๑๒ เมตร หรือตั้งอยู่ภายในระยะ ๕๐๐ เมตร จากบริเวณโดยรอบสถานีรถไฟฟ้าขนส่งมวลชน',
    english:
      'In ย.10, hotels over 80 rooms and offices over 10,000 m² are prohibited unless on a public road with ROW ≥ 12 m or within 500 m of a mass-transit station. Condominiums carry no size or road condition in ย.10.',
    confidence: 'VERIFIED_PRIMARY',
  },
  plan_cl36_road: {
    instrument: PLAN,
    instrumentEn: PLAN_EN,
    clause: 'ข้อ 36 (2) (แก้คำผิด ร.จ. 130/91ก)',
    url: URL_PLAN,
    thai: '… ตั้งอยู่บนที่ดินแปลงใดแปลงหนึ่งซึ่งมีด้านใดด้านหนึ่งกว้างไม่น้อยกว่า ๑๒ เมตร ติดถนนสาธารณะซึ่งใช้เป็นทางเข้าออกที่มีขนาดเขตทางไม่น้อยกว่า ๑๒ เมตร ยาวต่อเนื่องกันโดยตลอดจนไปเชื่อมต่อกับถนนสาธารณะอื่น โดยด้านหนึ่งต้องมีขนาดเขตทางไม่น้อยกว่า ๑๒ เมตร และอีกด้านหนึ่งต้องมีขนาดเขตทางไม่น้อยกว่า ๘ เมตร และที่ดินแปลงนั้นตั้งอยู่ในระยะไม่เกิน ๒๐๐ เมตร จากริมเขตทางนั้น',
    english:
      '"On a road with ROW ≥ 12 m" means: a plot side ≥ 12 m on that public road, which continues at that width to connect with other public roads of ROW ≥ 12 m at one end and ≥ 8 m at the other, the plot lying within 200 m of the ROW edge.',
    confidence: 'VERIFIED_PRIMARY',
  },
  plan_cl37_station: {
    instrument: PLAN,
    instrumentEn: PLAN_EN,
    clause: 'ข้อ 37',
    url: URL_PLAN,
    thai: 'ให้วัดระยะจากแนวเขตชานชาลาสถานีรถไฟฟ้าขนส่งมวลชน',
    english: 'The 500 m station distance is measured from the boundary of the mass-transit station platform.',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr55_cl41_road_setback: {
    instrument: MR55,
    instrumentEn: MR55_EN,
    clause: 'ข้อ 41 วรรคสอง (1)–(3)',
    url: URL_MR55,
    thai: '(1) ถ้าถนนสาธารณะนั้นมีความกว้างน้อยกว่า 10 เมตร ให้ร่นแนวอาคารห่างจากกึ่งกลางถนนสาธารณะอย่างน้อย 6 เมตร (2) ถ้าถนนสาธารณะนั้นมีความกว้างตั้งแต่ 10 เมตรขึ้นไป แต่ไม่เกิน 20 เมตร ให้ร่นแนวอาคารห่างจากเขตถนนสาธารณะอย่างน้อย 1 ใน 10 ของความกว้างของถนนสาธารณะ (3) ถ้าถนนสาธารณะนั้นมีความกว้างเกิน 20 เมตรขึ้นไป ให้ร่นแนวอาคารห่างจากเขตถนนสาธารณะอย่างน้อย 2 เมตร',
    english:
      'Buildings > 2 storeys or > 8 m: road < 10 m wide → at least 6 m from the road centreline; 10–20 m → at least 1/10 of the width from the road boundary; > 20 m → at least 2 m from the road boundary.',
    confidence: 'VERIFIED_PRIMARY',
  },
  bma_cl50_road_setback: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 50',
    url: URL_BMA,
    thai: 'มิให้มีส่วนของอาคารล้ำเข้ามาในแนวร่นดังกล่าว ยกเว้นรั้วหรือกำแพงกั้นแนวเขตที่สูงไม่เกิน 2 เมตร',
    english: 'Same 6 m / W/10 / 2 m bands as MR55 ข้อ 41; no part of the building may project into the setback except a boundary fence ≤ 2 m high.',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr55_cl42_water: {
    instrument: MR55,
    instrumentEn: MR55_EN,
    clause: 'ข้อ 42',
    url: URL_MR55,
    thai: 'ถ้าแหล่งน้ำสาธารณะนั้นมีความกว้างน้อยกว่า 10 เมตร ต้องร่นแนวอาคารให้ห่างจากเขตแหล่งน้ำสาธารณะนั้นไม่น้อยกว่า 3 เมตร แต่ถ้าแหล่งน้ำสาธารณะนั้นมีความกว้างตั้งแต่ 10 เมตรขึ้นไป ต้องร่นแนวอาคารให้ห่างจากเขตแหล่งน้ำสาธารณะนั้นไม่น้อยกว่า 6 เมตร … บึง ทะเลสาบ หรือทะเล … ไม่น้อยกว่า 12 เมตร',
    english: 'Public waterway < 10 m wide → 3 m setback; ≥ 10 m → 6 m; lake, swamp or sea → 12 m, measured from the waterway boundary.',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr55_cl44_height_plane: {
    instrument: MR55,
    instrumentEn: MR55_EN,
    clause: 'ข้อ 44',
    url: URL_MR55,
    thai: 'ความสูงของอาคารไม่ว่าจากจุดหนึ่งจุดใด ต้องไม่เกินสองเท่าของระยะราบ วัดจากจุดนั้นไปตั้งฉากกับแนวเขตด้านตรงข้ามของถนนสาธารณะที่อยู่ใกล้อาคารนั้นที่สุด',
    english:
      'The height of a building at any point must not exceed twice the horizontal distance from that point, measured perpendicular to the far boundary of the nearest public road. Height is measured to the highest part of the building.',
    confidence: 'VERIFIED_PRIMARY',
  },
  bma_cl49_height_plane: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 49',
    url: URL_BMA,
    thai: 'ความสูงของอาคารไม่ว่าจากจุดหนึ่งจุดใด ต้องไม่เกิน 2 เท่าของระยะราบ วัดจากจุดนั้นไปตั้งฉากกับแนวถนนด้านตรงข้ามของถนนสาธารณะที่อยู่ใกล้อาคารนั้นที่สุด',
    english: 'Bangkok restatement of the 2:1 rule, measured from road level.',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr55_cl46_corner: {
    instrument: MR55,
    instrumentEn: MR55_EN,
    clause: 'ข้อ 46',
    url: URL_MR55,
    thai: 'อาคารหลังเดียวกันซึ่งอยู่ที่มุมถนนสาธารณะสองสายขนาดไม่เท่ากัน ความสูงของอาคาร ณ จุดใดต้องไม่เกินสองเท่าของระยะราบที่ใกล้ที่สุด จากจุดนั้นไปตั้งฉากกับแนวเขตถนนสาธารณะด้านตรงข้ามของสายที่กว้างกว่า และความยาวของอาคารตามแนวถนนสาธารณะที่แคบกว่าต้องไม่เกิน 60 เมตร',
    english: 'Corner of two unequal public roads: the wider road governs the 2:1 plane, and the building length along the narrower road must not exceed 60 m.',
    confidence: 'INTERPRETATION',
  },
  mr55_cl50_openings: {
    instrument: MR55,
    instrumentEn: MR55_EN,
    clause: 'ข้อ 50',
    url: URL_MR55,
    thai: '(1) อาคารที่มีความสูงไม่เกิน 9 เมตร ผนังหรือระเบียงต้องอยู่ห่างเขตที่ดินไม่น้อยกว่า 2 เมตร (2) อาคารที่มีความสูงเกิน 9 เมตร แต่ไม่ถึง 23 เมตร ผนังหรือระเบียงต้องอยู่ห่างเขตที่ดินไม่น้อยกว่า 3 เมตร',
    english:
      'Walls with windows, doors, vents or openings, and balconies: ≥ 2 m from the plot boundary if the building is ≤ 9 m high, ≥ 3 m if > 9 m and < 23 m.',
    confidence: 'VERIFIED_PRIMARY',
  },
  bma_cl54_openings: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 54',
    url: URL_BMA,
    thai: 'ช่องเปิด ประตู หน้าต่าง ช่องระบายอากาศ หรือริมระเบียง … ชั้นที่ 1–2 หรือสูงไม่เกิน 9 เมตร ไม่น้อยกว่า 2 เมตร ชั้นที่ 3 ขึ้นไปหรือสูงเกิน 9 เมตร ไม่น้อยกว่า 3 เมตร',
    english: 'Openings or balcony edges facing private land: 2 m for storeys 1–2 or ≤ 9 m; 3 m for storey 3 and above or > 9 m.',
    confidence: 'VERIFIED_PRIMARY',
  },
  bma_cl55_all_round: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 55',
    url: URL_BMA,
    thai: 'ที่ว่างโดยรอบอาคาร … ไม่น้อยกว่า 1 เมตร (อาคารสูงไม่เกิน 15 เมตร) … ไม่น้อยกว่า 2 เมตร (อาคารสูงเกิน 15 เมตร)',
    english: 'Open space all round the building of at least 1 m (building height ≤ 15 m) or 2 m (> 15 m).',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr33_cl1_definitions: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 1',
    url: URL_MR33,
    thai: '“อาคารสูง” … มีความสูงตั้งแต่ ๒๓.๐๐ เมตรขึ้นไป การวัดความสูงของอาคารให้วัดจากระดับพื้นดินที่ก่อสร้างถึงพื้นดาดฟ้า … “อาคารขนาดใหญ่พิเศษ” … พื้นที่รวมกันทุกชั้นหรือชั้นหนึ่งชั้นใดในหลังเดียวกันตั้งแต่ ๑๐,๐๐๐ ตารางเมตรขึ้นไป',
    english:
      'High-rise: height ≥ 23.00 m measured from ground to the roof-deck floor. Extra-large: total floor area, or any single storey, ≥ 10,000 m².',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr33_cl1_floor_area: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 1 “พื้นที่อาคาร” (MR50 ข้อ 2)',
    url: URL_MR33,
    thai: 'พื้นที่ของพื้นของอาคารแต่ละชั้นที่บุคคลเข้าอยู่หรือเข้าใช้สอยได้ภายในขอบเขตด้านนอกของคานหรือภายในพื้นนั้น หรือภายในขอบเขตด้านนอกของผนังของอาคาร และหมายความรวมถึงเฉลียงหรือระเบียงด้วย แต่ไม่รวมพื้นดาดฟ้าและบันไดนอกหลังคา',
    english: 'Floor area includes balconies and verandas, measured to the outer face of beams or walls; excludes the roof deck and stairs above the roof.',
    confidence: 'VERIFIED_PRIMARY',
  },
  bma_cl5_62_floor_area: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 5(62)',
    url: URL_BMA,
    thai: '“พื้นที่อาคาร” หมายความว่า พื้นที่ของพื้นของอาคารทุกชั้นที่บุคคลเข้าอยู่หรือเข้าใช้สอยได้ภายในขอบเขตด้านนอกของคาน หรือภายในพื้นนั้น หรือภายในขอบเขตด้านนอกของผนังของอาคาร และหมายความรวมถึงเฉลียงหรือระเบียงด้วย',
    english: 'Floor area = area of every storey people can occupy, to the outer edge of beams or walls, including verandas and balconies. Applying it to the plan’s FAR is an interpretation (D10).',
    confidence: 'INTERPRETATION',
  },
  mr33_cl2_access: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 2 (MR50 ข้อ 5)',
    url: URL_MR33,
    thai: '…ต้องมีด้านหนึ่งด้านใดของที่ดินนั้นยาวไม่น้อยกว่า ๑๒.๐๐ เมตร ติดถนนสาธารณะที่มีเขตทางกว้างไม่น้อยกว่า ๑๐.๐๐ เมตร ยาวต่อเนื่องกันโดยตลอดจนไปเชื่อมต่อกับถนนสาธารณะอื่นที่มีเขตทางกว้างไม่น้อยกว่า ๑๐.๐๐ เมตร … มากกว่า ๓๐,๐๐๐ ตารางเมตร … ๑๘.๐๐ เมตร',
    english:
      'High-rise / extra-large: one plot side ≥ 12 m on a public road with ROW ≥ 10 m (≥ 18 m if total floor area > 30,000 m²), continuing at that width until it joins another public road of the same width.',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr33_cl2_corridor: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 2 วรรคสาม',
    url: URL_MR33,
    thai: 'ที่ดินด้านที่ติดถนนสาธารณะ … ต้องมีความกว้างไม่น้อยกว่า ๑๒.๐๐ เมตร ยาวต่อเนื่องกันโดยตลอดจนถึงบริเวณที่ตั้งของอาคาร และที่ดินนั้นต้องว่างเพื่อสามารถใช้เป็นทางเข้าออกของรถดับเพลิงได้โดยสะดวกด้วย',
    english: 'The land on the road side must be ≥ 12 m wide all the way to the building and kept clear for fire-truck access.',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr33_cl3_fire_road: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 3 (MR50 ข้อ 6)',
    url: URL_MR33,
    thai: '…ต้องจัดให้มีถนนที่มีผิวการจราจรกว้างไม่น้อยกว่า ๖.๐๐ เมตร ที่ปราศจากสิ่งปกคลุมโดยรอบอาคาร เพื่อให้รถดับเพลิงสามารถเข้าออกได้โดยสะดวก',
    english: 'A paved, uncovered road with a traffic surface ≥ 6.00 m wide must run around the building for fire trucks.',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr33_cl4_6m: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 4 (MR50 ข้อ 7)',
    url: URL_MR33,
    thai: 'ส่วนที่เป็นขอบเขตนอกสุดของอาคารสูงหรืออาคารขนาดใหญ่พิเศษไม่ว่าจะอยู่ในระดับเหนือพื้นดินหรือต่ำกว่าระดับพื้นดินต้องห่างจากเขตที่ดินของผู้อื่นหรือถนนสาธารณะไม่น้อยกว่า ๖.๐๐ เมตร ทั้งนี้ ไม่รวมถึงส่วนที่เป็นฐานรากของอาคาร',
    english: 'The outermost extent of a high-rise or extra-large building, above or below ground, must be ≥ 6.00 m from other land and public roads (foundations excepted).',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr33_cl5_far10: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 5 (MR50 ข้อ 7)',
    url: URL_MR33,
    thai: '…อัตราส่วนพื้นที่อาคารรวมกันทุกชั้นของอาคารทุกหลังต่อพื้นที่ดินที่ใช้เป็นที่ตั้งอาคารไม่เกิน 10 ต่อ 1',
    english: 'FAR of all buildings on the plot of a high-rise or extra-large building ≤ 10:1.',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr33_cl6_open_space: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 6 (MR50 ข้อ 7)',
    url: URL_MR33,
    thai: 'อาคารที่อยู่อาศัยต้องมีที่ว่างไม่น้อยกว่าร้อยละ 30 ของพื้นที่ดินที่ใช้เป็นที่ตั้งอาคาร … อาคารพาณิชย์ โรงงาน อาคารสาธารณะ และอาคารอื่นที่ไม่ได้ใช้เป็นที่อยู่อาศัย … ร้อยละ 10',
    english: 'High-rise / extra-large: open space ≥ 30 % of the site for residential use; ≥ 10 % for commercial, public and other non-residential use (30 % if any residential use).',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr33_cl7_basement: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 7',
    url: URL_MR33,
    thai: 'ห้ามใช้เป็นที่อยู่อาศัย',
    english: 'Basement storeys of a high-rise may not be used for residential use.',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr33_def_open_space: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 1 “ที่ว่าง” (MR50 ข้อ 4)',
    url: URL_MR33,
    thai: 'พื้นที่อันปราศจากหลังคาหรือสิ่งก่อสร้างปกคลุม … หรือที่จอดรถ ที่อยู่ภายนอกอาคารก็ได้ และให้หมายความรวมถึงพื้นที่ของสิ่งก่อสร้างหรืออาคารที่สูงจากระดับพื้นดินไม่เกิน ๑.๒๐ เมตร และไม่มีหลังคา',
    english: 'Open space = area without roof or structure overhead; may include outdoor parking and uncovered structures ≤ 1.20 m high.',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr55_cl33_open_space: {
    instrument: MR55,
    instrumentEn: MR55_EN,
    clause: 'ข้อ 33',
    url: URL_MR55,
    thai: '(1) อาคารอยู่อาศัย และอาคารอยู่อาศัยรวม ต้องมีที่ว่างไม่น้อยกว่า 30 ใน 100 ส่วนของพื้นที่ชั้นใดชั้นหนึ่งที่มากที่สุดของอาคาร (2) … อาคารสาธารณะ และอาคารอื่นซึ่งไม่ได้ใช้เป็นที่อยู่อาศัย ต้องมีที่ว่างไม่น้อยกว่า 10 ใน 100 ส่วน …',
    english: 'Residential and multi-family buildings: open space ≥ 30 % of the largest storey; other buildings 10 % (30 % if partly residential).',
    confidence: 'VERIFIED_PRIMARY',
  },
  bma_cl52_open_space: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 52 (1)–(2)',
    url: URL_BMA,
    thai: 'อาคารอยู่อาศัย ต้องมีที่ว่างไม่น้อยกว่า 30 ใน 100 ส่วนของพื้นที่ที่ดิน … อาคารสาธารณะและอาคารอื่น ซึ่งไม่ได้ใช้เป็นที่อยู่อาศัย … 10 ใน 100 ส่วน',
    english: 'Residential buildings: open space ≥ 30 % of the land; public and other non-residential buildings 10 %.',
    confidence: 'VERIFIED_PRIMARY',
  },
  bma_cl52_7_rear_walkway: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 52 (7)',
    url: URL_BMA,
    thai: 'จะต้องมีที่ว่างโดยปราศจากสิ่งปกคลุมเป็นทางเดินหลังอาคารได้ถึงกัน กว้างไม่น้อยกว่า 2 เมตร',
    english: 'Commercial, industrial and public buildings need an uncovered rear walkway ≥ 2 m wide, connected through.',
    confidence: 'VERIFIED_PRIMARY',
  },
  bma_cl53_frontage: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 53 (กับ ข้อ 52(6))',
    url: URL_BMA,
    thai: 'แนวอาคารด้านที่ประชิดติดริมทางสาธารณะ ต้องมีความยาวมากกว่า 1 ใน 8 ส่วนของความยาวเส้นรอบรูปภายนอกของอาคาร ทั้งนี้ แนวอาคารด้านที่ประชิดติดทางสาธารณะต้องห่างทางสาธารณะไม่เกิน 20 เมตร',
    english: 'The building face adjoining the public road must be longer than 1/8 of the building’s outer perimeter and lie within 20 m of the road; otherwise ข้อ 52(6) front open space applies.',
    confidence: 'VERIFIED_PRIMARY',
  },
  bma_cl84_parking: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 84 (2), (3), (6), (16) และ ข้อ 85',
    url: URL_BMA,
    thai: '(3) อาคารอยู่อาศัยรวมหรืออาคารชุด ให้มีที่จอดรถ 1 คันต่อ 1 ห้องชุด … (16) อาคารขนาดใหญ่ ให้มีที่จอดรถ 1 คันต่อพื้นที่อาคาร 120 ตารางเมตร หรือให้มีที่จอดรถตามจำนวนที่กำหนดของแต่ละประเภทของอาคาร … ให้ถือที่จอดรถจำนวนที่มากกว่าเป็นเกณฑ์บังคับ',
    english:
      'Condo: 1 per unit (units ≥ 60 m², ข้อ 83(3)). Hotel: 10 for the first 30 rooms, +1 per 5 rooms to 100, +1 per 10 beyond. Office: 1 per 60 m². Large building (> 2,000 m², or ≥ 15 m and > 1,000 m²): the greater of 1 per 120 m² and the per-use sum. Fractions round up (ข้อ 85).',
    confidence: 'VERIFIED_PRIMARY',
  },
  mr55_cl1_large_building: {
    instrument: MR55,
    instrumentEn: MR55_EN,
    clause: 'ข้อ 1 “อาคารขนาดใหญ่”',
    url: URL_MR55,
    thai: 'อาคารที่มีพื้นที่รวมกันทุกชั้นหรือชั้นหนึ่งชั้นใดในหลังเดียวกันเกิน 2,000 ตารางเมตร หรืออาคารที่มีความสูงตั้งแต่ 15.00 เมตรขึ้นไป และมีพื้นที่รวมกันทุกชั้นหรือชั้นหนึ่งชั้นใดในหลังเดียวกันเกิน 1,000 ตารางเมตร แต่ไม่เกิน 2,000 ตารางเมตร',
    english: 'Large building: total floor area (or any storey) > 2,000 m², or height ≥ 15.00 m with > 1,000 m² (height to the roof-deck floor).',
    confidence: 'VERIFIED_PRIMARY',
  },
  eia_2566: {
    instrument: 'ประกาศกระทรวงทรัพยากรธรรมชาติและสิ่งแวดล้อม (พ.ศ. 2566) บัญชีท้าย 4',
    instrumentEn: 'MoNRE notification on projects requiring an EIA, B.E. 2566, Annex 4 (rows 27, 30, 31)',
    clause: 'ลำดับที่ 27, 30, 31',
    url: URL_EIA,
    thai: '31 อาคารอยู่อาศัยรวมตามกฎหมายว่าด้วยการควบคุมอาคาร — ที่มีจำนวนห้องชุดหรือห้องพักตั้งแต่ 80 ห้องขึ้นไป หรือมีพื้นที่ใช้สอยตั้งแต่ 4,000 ตารางเมตรขึ้นไป',
    english:
      'EIA required: condominium ≥ 80 units or ≥ 4,000 m² usable area (row 31); hotel ≥ 80 rooms or ≥ 4,000 m² (row 30); private office in a high-rise (≥ 23 m) or ≥ 10,000 m² building (row 27).',
    confidence: 'VERIFIED_PRIMARY',
  },
} satisfies Record<string, Citation>;

export type CitationKey = keyof typeof CITATIONS;

export function cite(...keys: CitationKey[]): Citation[] {
  return keys.map((k) => ({ ...CITATIONS[k] }));
}
