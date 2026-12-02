/** Internal planar geometry in local UTM 47N metres (origin shifted to the plot's first vertex). */
export type Pt = [number, number];
/** Open ring: first vertex is NOT repeated at the end. Outer rings CCW, holes CW. */
export type Ring = Pt[];
/** Polygon: [outer, ...holes]. */
export type Poly = Ring[];
export type MPoly = Poly[];

export interface BBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}
