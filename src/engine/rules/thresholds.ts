/** Threshold helpers (D23, D24) — the names the verification harness expects. */
import { accessRowRequiredM, isExtraLarge, isHighRise, roadSetbackM } from './buildingControl';

export { isHighRise, isExtraLarge };
/** 10 m if GFA ≤ 30,000.00 m², else 18 m (MR33 ข้อ 2). */
export const accessMinRowM = accessRowRequiredM;
/** MR55 ข้อ 41 setback measured from the plot (= ROW) edge. */
export const roadSetbackFromEdgeM = roadSetbackM;
