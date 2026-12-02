/**
 * Zone lookup by polygon intersection with the baked BMA zoning layer (DECISIONS D3), and the
 * station-platform distance used by the ข้อ 37 condition (D18: plot's FARTHEST point).
 */
import type { EngineContext, LngLat, PlatformProps, ZonePart, ZoningProps, ZoningResult } from '../contracts/engine';
import { toUtm, openRing } from './geo/project';
import type { BBox, MPoly, Poly, Pt } from './geo/types';
import { bboxIntersects, bboxOfPoints, mpolyArea, pointInPoly, pointSegDist, segSegDist } from './geo/polygon';
import { intersection } from './geo/clip';
import type { PlotModel } from './plot';
import { SUPPORTED_ZONE, ZONE_BOUNDARY_REVIEW_M, ZONE_SPLIT_SHARE, ZONING_DISCLAIMER } from './rules/zoning';

interface PreparedZone {
  props: ZoningProps;
  /** Absolute UTM polygons. */
  polys: { poly: Poly; bbox: BBox }[];
  bbox: BBox;
}
interface PreparedPlatform {
  props: PlatformProps;
  /** Absolute UTM: segments (lines/rings) and/or a point, plus polygons for containment. */
  segments: [Pt, Pt][];
  points: Pt[];
  polys: Poly[];
}
interface PreparedContext {
  zones: PreparedZone[];
  platforms: PreparedPlatform[];
}

const cache = new WeakMap<EngineContext, PreparedContext>();

function ringUtm(r: LngLat[] | GeoJSON.Position[]): Pt[] {
  return openRing(r.map((p) => toUtm([p[0] as number, p[1] as number])));
}

export function prepareContext(ctx: EngineContext): PreparedContext {
  const hit = cache.get(ctx);
  if (hit) return hit;
  const zones: PreparedZone[] = [];
  for (const f of ctx.zoning?.features ?? []) {
    if (!f.geometry || !f.properties) continue;
    const g = f.geometry;
    const polysRaw: GeoJSON.Position[][][] = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    const polys = polysRaw.map((p) => {
      const poly = p.map((r) => ringUtm(r));
      return { poly, bbox: bboxOfPoints(poly[0] ?? []) };
    });
    if (polys.length === 0) continue;
    const bbox = bboxOfPoints(polys.flatMap((p) => [
      [p.bbox.minX, p.bbox.minY] as Pt,
      [p.bbox.maxX, p.bbox.maxY] as Pt,
    ]));
    zones.push({ props: f.properties, polys, bbox });
  }
  const platforms: PreparedPlatform[] = [];
  for (const f of ctx.platforms?.features ?? []) {
    if (!f.geometry || !f.properties) continue;
    const g = f.geometry;
    const segments: [Pt, Pt][] = [];
    const points: Pt[] = [];
    const polys: Poly[] = [];
    if (g.type === 'Point') points.push(toUtm([g.coordinates[0] as number, g.coordinates[1] as number]));
    else if (g.type === 'LineString') {
      const pts = g.coordinates.map((p) => toUtm([p[0] as number, p[1] as number]));
      for (let i = 0; i + 1 < pts.length; i++) segments.push([pts[i]!, pts[i + 1]!]);
      if (pts.length >= 4) {
        const a = pts[0]!;
        const b = pts[pts.length - 1]!;
        if (a[0] === b[0] && a[1] === b[1]) polys.push([openRing(pts)]);
      }
    } else if (g.type === 'Polygon') {
      const poly = g.coordinates.map((r) => ringUtm(r));
      polys.push(poly);
      for (const r of poly) for (let i = 0; i < r.length; i++) segments.push([r[i]!, r[(i + 1) % r.length]!]);
    }
    platforms.push({ props: f.properties, segments, points, polys });
  }
  const prepared = { zones, platforms };
  cache.set(ctx, prepared);
  return prepared;
}

export function lookupZoning(plot: PlotModel, ctx: EngineContext): ZoningResult {
  const prep = prepareContext(ctx);
  const o = plot.proj.origin;
  const plotUtm: Pt[] = plot.ring.map((p) => [p[0] + o[0], p[1] + o[1]]);
  const pb = bboxOfPoints(plotUtm);
  const plotLocal: MPoly = [[plot.ring]];
  const parts: ZonePart[] = [];
  const reviewReasons: string[] = [];
  let nearBoundary = false;
  let nearestBoundaryM = Infinity;

  for (const z of prep.zones) {
    if (!bboxIntersects(z.bbox, pb, ZONE_BOUNDARY_REVIEW_M + 1)) continue;
    let area = 0;
    for (const { poly, bbox } of z.polys) {
      if (!bboxIntersects(bbox, pb, ZONE_BOUNDARY_REVIEW_M + 1)) continue;
      // boundary proximity (D3): any zone boundary segment within 2 m of any plot edge
      for (const ring of poly) {
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i]!;
          const b = ring[(i + 1) % ring.length]!;
          const sb = { minX: Math.min(a[0], b[0]), minY: Math.min(a[1], b[1]), maxX: Math.max(a[0], b[0]), maxY: Math.max(a[1], b[1]) };
          if (!bboxIntersects(sb, pb, ZONE_BOUNDARY_REVIEW_M)) continue;
          for (let j = 0; j < plotUtm.length; j++) {
            const d = segSegDist(a, b, plotUtm[j]!, plotUtm[(j + 1) % plotUtm.length]!);
            if (d < nearestBoundaryM) nearestBoundaryM = d;
          }
          // a boundary segment strictly inside the plot
          if (pointInPoly(a, [plotUtm])) nearestBoundaryM = 0;
        }
      }
      if (!bboxIntersects(bbox, pb)) continue;
      const local: MPoly = [poly.map((r) => r.map((p) => [p[0] - o[0], p[1] - o[1]] as Pt))];
      area += mpolyArea(intersection(plotLocal, local));
    }
    if (area > 1e-6) {
      parts.push({
        zone: z.props.zone,
        subzone: z.props.subzone,
        far: z.props.far,
        osrPct: z.props.osrPct,
        areaM2: area,
        share: area / plot.areaM2,
      });
    }
  }
  // merge duplicate subzones (multi-feature zones)
  const merged = new Map<string, ZonePart>();
  for (const p of parts) {
    const m = merged.get(p.subzone);
    if (m) {
      m.areaM2 += p.areaM2;
      m.share += p.share;
    } else merged.set(p.subzone, { ...p });
  }
  const list = [...merged.values()].sort((a, b) => b.areaM2 - a.areaM2);
  const primary = list[0] ?? null;

  if (nearestBoundaryM <= ZONE_BOUNDARY_REVIEW_M) nearBoundary = true;
  const significant = list.filter((p) => p.share > ZONE_SPLIT_SHARE);
  if (significant.length > 1)
    reviewReasons.push(
      `Plot lies in ${significant.length} zones (${significant.map((p) => `${p.subzone} ${(p.share * 100).toFixed(1)} %`).join(', ')}). The plan is silent on split plots; floor area is not pooled.`,
    );
  if (nearBoundary)
    reviewReasons.push(
      `A zone boundary in the GIS layer passes within ${ZONE_BOUNDARY_REVIEW_M} m of the plot (nearest ${nearestBoundaryM.toFixed(1)} m); the legal boundary description prevails.`,
    );
  const covered = list.reduce((s, p) => s + p.share, 0);
  if (covered < 0.995)
    reviewReasons.push(
      covered < 1e-6
        ? 'The plot is outside the baked zoning data.'
        : `${((1 - covered) * 100).toFixed(1)} % of the plot is not covered by the baked zoning data.`,
    );
  return {
    parts: list,
    primary,
    requiresManualReview: reviewReasons.length > 0,
    reviewReasons,
    supported: primary?.zone === SUPPORTED_ZONE,
    disclaimer: ZONING_DISCLAIMER,
  };
}

export interface StationDistance {
  station: string;
  network: string;
  /** Distance from the platform boundary to the plot's farthest point (D18). */
  farthestM: number;
  approximate: boolean;
}

/** Nearest station by farthest-point distance (the whole plot must be within 500 m, D18). */
export function stationDistance(plot: PlotModel, ctx: EngineContext): StationDistance | null {
  const prep = prepareContext(ctx);
  const o = plot.proj.origin;
  const verts: Pt[] = plot.ring.map((p) => [p[0] + o[0], p[1] + o[1]]);
  let best: StationDistance | null = null;
  for (const pf of prep.platforms) {
    let far = 0;
    for (const v of verts) {
      let d = Infinity;
      if (pf.polys.some((poly) => pointInPoly(v, poly))) d = 0;
      for (const [a, b] of pf.segments) d = Math.min(d, pointSegDist(v, a, b));
      for (const p of pf.points) d = Math.min(d, Math.hypot(v[0] - p[0], v[1] - p[1]));
      far = Math.max(far, d);
    }
    if (!Number.isFinite(far)) continue;
    if (!best || far < best.farthestM)
      best = { station: pf.props.station, network: pf.props.network, farthestM: far, approximate: !!pf.props.approximate };
  }
  return best;
}
