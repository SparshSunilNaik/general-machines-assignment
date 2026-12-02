import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { MPoly, Pt, Ring } from './types';
import { capsule, disk, edgeBands } from './bands';
import { difference, intersection, union } from './clip';
import { mpolyArea, pointInRing, pointSegDist, ringSignedArea } from './polygon';
import { clipToConvexFast, subtractStripsFast } from './fastclip';
import { largestInscribedRect, verifyRect } from './inscribedRect';
import { convexHull } from './hull';

/** Star-shaped (radial) polygon: CCW, simple, possibly very concave. */
const arbStar = fc
  .array(fc.double({ min: 12, max: 60, noNaN: true }), { minLength: 3, maxLength: 12 })
  .map((radii): Ring => radii.map((r, i) => [r * Math.cos((2 * Math.PI * i) / radii.length), r * Math.sin((2 * Math.PI * i) / radii.length)] as Pt));

describe('capsule bands', () => {
  it('circumscribed capsule never under-covers: every point within s of the segment is inside', () => {
    fc.assert(
      fc.property(
        fc.tuple(fc.double({ min: -50, max: 50, noNaN: true }), fc.double({ min: -50, max: 50, noNaN: true })),
        fc.tuple(fc.double({ min: -50, max: 50, noNaN: true }), fc.double({ min: -50, max: 50, noNaN: true })),
        fc.double({ min: 0.5, max: 20, noNaN: true }),
        fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }),
        fc.double({ min: 0, max: 0.999, noNaN: true }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (a, b, s, ang, frac, t) => {
          const c = capsule(a, b, s)[0]!;
          // a point at distance frac·s from a point on the segment
          const q: Pt = [a[0] + t * (b[0] - a[0]) + frac * s * Math.cos(ang), a[1] + t * (b[1] - a[1]) + frac * s * Math.sin(ang)];
          return pointInRing(q, c);
        },
      ),
      { numRuns: 300 },
    );
  });

  it('circumscribed capsule over-covers by at most the 16-segment arc tolerance (0.5 %)', () => {
    const s = 6;
    const c = capsule([0, 0], [30, 0], s)[0]!;
    for (const v of c) expect(pointSegDist(v, [0, 0], [30, 0])).toBeLessThanOrEqual((s / Math.cos(Math.PI / 32)) * (1 + 1e-12));
    expect(c.length).toBeGreaterThanOrEqual(2 * 16);
    expect(ringSignedArea(c)).toBeGreaterThan(0);
  });

  it('inscribed disc lies inside the true circle; circumscribed contains it', () => {
    for (const v of disk([0, 0], 5, 'inscribed')) expect(Math.hypot(v[0], v[1])).toBeLessThanOrEqual(5 + 1e-9);
    expect(mpolyArea([[disk([0, 0], 5)]])).toBeGreaterThan(Math.PI * 25);
  });

  it('edgeBands (rectangles + needed discs) matches the union of full capsules inside any star plot (within arc tolerance, never under-covering)', () => {
    fc.assert(
      fc.property(arbStar, fc.array(fc.double({ min: 0, max: 8, noNaN: true }), { minLength: 12, maxLength: 12 }), (ring, ds) => {
        const d = ring.map((_, i) => (ds[i]! < 0.1 ? 0 : ds[i]!));
        const P: MPoly = [[ring]];
        const fast = mpolyArea(intersection(P, edgeBands(ring, d)));
        const capsOf = (mode: 'circumscribed' | 'inscribed') =>
          ring.map((a, i) => capsule(a, ring[(i + 1) % ring.length]!, d[i]!, mode)).filter((_, i) => d[i]! > 0);
        const area = (caps: ReturnType<typeof capsOf>) => (caps.length ? mpolyArea(intersection(P, union(...caps.map((c) => [c])))) : 0);
        const inner = area(capsOf('inscribed'));
        const outer = area(capsOf('circumscribed'));
        return fast >= inner - 1e-6 && fast <= outer * 1.01 + 1e-6;
      }),
      { numRuns: 60 },
    );
  });
});

describe('convex fast paths agree with polyclip', () => {
  it('clipToConvexFast = polyclip intersection on convex input', () => {
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.double({ min: -40, max: 40, noNaN: true }), fc.double({ min: -40, max: 40, noNaN: true })), { minLength: 3, maxLength: 10 }),
        fc.array(fc.tuple(fc.double({ min: -40, max: 40, noNaN: true }), fc.double({ min: -40, max: 40, noNaN: true })), { minLength: 3, maxLength: 10 }),
        (a, b) => {
          const A = convexHull(a as Pt[]);
          const B = convexHull(b as Pt[]);
          if (A.length < 3 || B.length < 3 || Math.abs(ringSignedArea(A)) < 20 || Math.abs(ringSignedArea(B)) < 20) return true;
          const fast = mpolyArea(clipToConvexFast([[A]], B));
          const ref = mpolyArea(intersection([[A]], [[B]]));
          return Math.abs(fast - ref) <= 1e-6 * Math.max(1, ref) + 0.5; // slivers < 0.5 m² are dropped
        },
      ),
      { numRuns: 200 },
    );
  });

  it('subtractStripsFast = polyclip difference with the strip polygon', () => {
    const base: Ring = [
      [0, 0],
      [50, 0],
      [55, 40],
      [0, 45],
    ];
    for (const s of [0.5, 5, 20, 60]) {
      const a: Pt = [0, 0];
      const n: Pt = [0, 1];
      const stripPoly: Ring = [
        [-500, -s],
        [500, -s],
        [500, s],
        [-500, s],
      ];
      const fast = mpolyArea(subtractStripsFast([[base]], [[a, n, s]], () => [stripPoly]));
      const ref = mpolyArea(difference([[base]], [[stripPoly]]));
      expect(fast).toBeCloseTo(ref, 6);
    }
  });
});

describe('largest inscribed rectangle', () => {
  it('finds the full rectangle of a 40 × 20 m rectangle (depth cap 22)', () => {
    const r = largestInscribedRect(
      [
        [
          [
            [0, 0],
            [40, 0],
            [40, 20],
            [0, 20],
          ],
        ],
      ],
      { minSide: 12, maxDepth: 22, fineRes: 0.25 },
    );
    expect(r).not.toBeNull();
    expect(r!.areaM2).toBeGreaterThan(40 * 20 * 0.97);
  });

  it('respects the depth cap and min width, and stays inside concave star plots', () => {
    fc.assert(
      fc.property(arbStar, (ring) => {
        const mp: MPoly = [[ring]];
        const r = largestInscribedRect(mp, { minSide: 12, maxDepth: 22 });
        if (!r) return true;
        return r.depthM <= 22 + 1e-9 && r.lengthM >= 12 - 1e-9 && r.depthM >= 12 - 1e-9 && verifyRect(mp, r);
      }),
      { numRuns: 25 },
    );
  });

  it('returns null when no 12 m-wide rectangle fits', () => {
    const thin: MPoly = [
      [
        [
          [0, 0],
          [80, 0],
          [80, 10],
          [0, 10],
        ],
      ],
    ];
    expect(largestInscribedRect(thin, { minSide: 12, maxDepth: 22 })).toBeNull();
  });
});
