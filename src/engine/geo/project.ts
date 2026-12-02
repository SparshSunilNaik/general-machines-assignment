import proj4 from 'proj4';
import type { LngLat, MultiPolygonLngLat } from '../../contracts/engine';
import type { MPoly, Pt } from './types';

/** UTM zone 47N on WGS84 (EPSG:32647) — BMA's own spatial reference (DECISIONS D16). */
export const UTM47N = '+proj=utm +zone=47 +datum=WGS84 +units=m +no_defs';
const WGS84 = 'EPSG:4326';

const converter = proj4(WGS84, UTM47N);

/** Absolute UTM 47N metres. */
export function toUtm(p: LngLat): Pt {
  const r = converter.forward([p[0], p[1]]);
  return [r[0] as number, r[1] as number];
}

export function fromUtm(p: Pt): LngLat {
  const r = converter.inverse([p[0], p[1]]);
  return [r[0] as number, r[1] as number];
}

/**
 * Projector with a local origin. All engine maths runs in metres relative to `origin` (a UTM point),
 * which keeps coordinates small and floating-point booleans well conditioned.
 */
export class Projector {
  readonly origin: Pt;
  constructor(origin: Pt) {
    this.origin = origin;
  }
  static fromLngLat(first: LngLat): Projector {
    return new Projector(toUtm(first));
  }
  toLocal(p: LngLat): Pt {
    const u = toUtm(p);
    return [u[0] - this.origin[0], u[1] - this.origin[1]];
  }
  utmToLocal(u: Pt): Pt {
    return [u[0] - this.origin[0], u[1] - this.origin[1]];
  }
  toLngLat(p: Pt): LngLat {
    return fromUtm([p[0] + this.origin[0], p[1] + this.origin[1]]);
  }
  /** Internal open rings → GeoJSON-style closed rings in [lng, lat]. */
  mpolyToLngLat(mp: MPoly): MultiPolygonLngLat {
    return mp.map((poly) =>
      poly.map((ring) => {
        const out = ring.map((p) => this.toLngLat(p));
        const first = out[0];
        if (first) out.push([first[0], first[1]]);
        return out;
      }),
    );
  }
  /** GeoJSON-style rings (closed or open) → internal open rings. */
  mpolyFromLngLat(mp: MultiPolygonLngLat): MPoly {
    return mp.map((poly) =>
      poly.map((ring) => {
        const pts = ring.map((p) => this.toLocal(p));
        return openRing(pts);
      }),
    );
  }
}

export function openRing(pts: Pt[]): Pt[] {
  if (pts.length > 1) {
    const a = pts[0]!;
    const b = pts[pts.length - 1]!;
    if (a[0] === b[0] && a[1] === b[1]) return pts.slice(0, -1);
  }
  return pts;
}
