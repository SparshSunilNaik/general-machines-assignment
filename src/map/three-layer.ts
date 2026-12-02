/**
 * three.js massing layer, drawn inside MapLibre's WebGL context (one context, shared depth buffer, so the
 * envelope and the design intersect the fill-extrusion neighbours correctly).
 *
 * Precision: meshes are built in local metres (x = east, y = north, z = up) about an origin near the plot,
 * and placed with a single model matrix origin→Mercator. The MVP × model product is formed in float64
 * (three's Matrix4 uses JS numbers) before upload, so vertices never carry large Mercator offsets in float32
 * and nothing jitters while the camera moves.
 *
 * Exactness: every storey is extruded from its own MultiPolygon exactly as the engine returned it
 * (all parts, all holes) between zBottomM and zTopM. Nothing is smoothed, merged or decorated.
 */
import * as THREE from 'three';
import { MercatorCoordinate, type CustomLayerInterface, type CustomRenderMethodInput, type Map as MLMap } from 'maplibre-gl';
import type { Design, Envelope, LngLat, MultiPolygonLngLat, StoreyUse } from '../contracts/engine';
import { openRing } from './geometry';

/** Single source of truth for design-use colours (the app legend and storey table import this). */
export const USE_COLOURS: Record<StoreyUse, string> = {
  residential: '#C7A27A',
  hotel: '#B5838D',
  office: '#8FA5BF',
  lobby_amenity: '#D9C46C',
  parking: '#9C9A92',
  plant: '#6F7A72',
};

export const ENVELOPE_COLOUR = '#3B82F6';
const ENVELOPE_EDGE = '#1D4ED8';

interface Origin {
  lngLat: LngLat;
  merc: MercatorCoordinate;
  /** Mercator units per metre at the origin. */
  scale: number;
}

function disposeObject(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    // materials are shared and owned by the layer; disposed in onRemove
  });
}

export class MassingLayer implements CustomLayerInterface {
  readonly id: string;
  readonly type = 'custom' as const;
  readonly renderingMode = '3d' as const;

  private map: MLMap | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.Camera();
  private readonly root = new THREE.Group();
  private readonly envelopeGroup = new THREE.Group();
  private readonly designGroup = new THREE.Group();
  private origin: Origin | null = null;

  private envelope: Envelope | null = null;
  private design: Design | null = null;
  private envelopeDirty = false;
  private designDirty = false;
  private rafId = 0;

  private readonly mats = {
    envFill: new THREE.MeshBasicMaterial({
      color: ENVELOPE_COLOUR,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
    // Storey caps are fainter than walls: stacked caps would otherwise read as a solid block.
    envCap: new THREE.MeshBasicMaterial({
      color: ENVELOPE_COLOUR,
      transparent: true,
      opacity: 0.06,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
    envEdge: new THREE.LineBasicMaterial({ color: ENVELOPE_EDGE, transparent: true, opacity: 0.75, depthWrite: false }),
    designEdge: new THREE.LineBasicMaterial({ color: '#1F2937', transparent: true, opacity: 0.45 }),
    basementEdge: new THREE.LineDashedMaterial({ color: '#374151', dashSize: 1.2, gapSize: 0.8, transparent: true, opacity: 0.5 }),
    design: new Map<StoreyUse, THREE.MeshLambertMaterial>(),
  };

  private readonly m4 = new THREE.Matrix4();
  private readonly model = new THREE.Matrix4();

  constructor(id = 'gm-massing') {
    this.id = id;
    this.root.add(this.envelopeGroup, this.designGroup);
    this.scene.add(this.root);
    // Matte, low-contrast lighting: a soft hemisphere fill plus one key light from the south-east.
    const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.6);
    hemi.position.set(0, 0, 1); // local frame is z-up
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(0.55, -0.45, 1).normalize();
    this.scene.add(sun);
    this.scene.add(sun.target);
    for (const [use, col] of Object.entries(USE_COLOURS) as [StoreyUse, string][]) {
      this.mats.design.set(
        use,
        new THREE.MeshLambertMaterial({ color: col, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
      );
    }
  }

  // ───────────────────────── CustomLayerInterface ─────────────────────────

  onAdd(map: MLMap, gl: WebGL2RenderingContext) {
    this.map = map;
    this.renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
    this.renderer.autoClear = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Rebuild anything set before the layer was attached.
    if (this.envelope) this.envelopeDirty = true;
    if (this.design) this.designDirty = true;
    this.flush();
  }

  onRemove() {
    cancelAnimationFrame(this.rafId);
    disposeObject(this.envelopeGroup);
    disposeObject(this.designGroup);
    this.envelopeGroup.clear();
    this.designGroup.clear();
    this.mats.envFill.dispose();
    this.mats.envCap.dispose();
    this.mats.envEdge.dispose();
    this.mats.designEdge.dispose();
    this.mats.basementEdge.dispose();
    for (const m of this.mats.design.values()) m.dispose();
    // The context belongs to MapLibre: do not call renderer.dispose()/forceContextLoss().
    this.renderer = null;
    this.map = null;
  }

  render(_gl: WebGL2RenderingContext, options: CustomRenderMethodInput) {
    if (!this.renderer || !this.origin) return;
    if (!this.envelopeGroup.visible && !this.designGroup.visible) return;
    if (!this.envelopeGroup.children.length && !this.designGroup.children.length) return;
    // mainMatrix: Mercator (0..1, z in Mercator units) → clip space, float64.
    const mvp = this.m4.fromArray(options.defaultProjectionData.mainMatrix as unknown as number[]);
    this.camera.projectionMatrix.copy(mvp).multiply(this.model);
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
    this.renderer.resetState();
    this.renderer.render(this.scene, this.camera);
  }

  // ───────────────────────── public API ─────────────────────────

  /** Set the local origin (normally the plot centroid). Rebuilds meshes only if it moved materially. */
  setOrigin(p: LngLat) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1]) || Math.abs(p[1]) > 85) return;
    if (this.origin) {
      const dx = (p[0] - this.origin.lngLat[0]) * 111_320 * Math.cos((p[1] * Math.PI) / 180);
      const dy = (p[1] - this.origin.lngLat[1]) * 110_574;
      if (Math.hypot(dx, dy) < 2_000) return; // float32 is exact to < 0.1 mm within 2 km of the origin
    }
    const merc = MercatorCoordinate.fromLngLat({ lng: p[0], lat: p[1] }, 0);
    const scale = merc.meterInMercatorCoordinateUnits();
    this.origin = { lngLat: p, merc, scale };
    // local (east, north, up) metres → Mercator (x east, y south, z up)
    this.model.makeTranslation(merc.x, merc.y, 0).multiply(new THREE.Matrix4().makeScale(scale, -scale, scale));
    if (this.envelope) this.envelopeDirty = true;
    if (this.design) this.designDirty = true;
    this.schedule();
  }

  setEnvelope(env: Envelope | null) {
    if (env === this.envelope) return;
    this.envelope = env;
    this.envelopeDirty = true;
    this.schedule();
  }

  setDesign(d: Design | null) {
    if (d === this.design) return;
    this.design = d;
    this.designDirty = true;
    this.schedule();
  }

  setVisibility(envelope: boolean, design: boolean) {
    if (this.envelopeGroup.visible === envelope && this.designGroup.visible === design) return;
    this.envelopeGroup.visible = envelope;
    this.designGroup.visible = design;
    this.updateGhost();
    this.map?.triggerRepaint();
  }

  /**
   * With a design on screen the envelope becomes a ghost (thin edges, near-clear faces, drawn after the
   * opaque massing) so it frames the design instead of hiding it; otherwise it keeps its full read.
   */
  private updateGhost() {
    const ghost = this.designGroup.visible && this.designGroup.children.length > 0;
    const m = this.mats;
    m.envFill.opacity = ghost ? 0.06 : 0.16;
    m.envCap.opacity = ghost ? 0.03 : 0.06;
    m.envEdge.opacity = ghost ? 0.16 : 0.75;
  }

  /** Heavy rebuilds are coalesced to one per animation frame. */
  private schedule() {
    if (this.rafId) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      this.flush();
    });
  }

  private flush() {
    if (!this.origin) {
      const seed = firstPoint(this.envelope) ?? firstPointDesign(this.design);
      if (!seed) {
        if (this.envelopeDirty) this.clearGroup(this.envelopeGroup);
        if (this.designDirty) this.clearGroup(this.designGroup);
        this.envelopeDirty = this.designDirty = false;
        return;
      }
      this.setOrigin(seed);
    }
    if (this.envelopeDirty) {
      this.envelopeDirty = false;
      this.buildEnvelope();
    }
    if (this.designDirty) {
      this.designDirty = false;
      this.buildDesign();
    }
    this.updateGhost();
    this.map?.triggerRepaint();
  }

  private clearGroup(g: THREE.Group) {
    disposeObject(g);
    g.clear();
  }

  // ───────────────────────── mesh building ─────────────────────────

  private toLocal(p: LngLat): THREE.Vector2 {
    const o = this.origin!;
    const m = MercatorCoordinate.fromLngLat({ lng: p[0], lat: p[1] }, 0);
    return new THREE.Vector2((m.x - o.merc.x) / o.scale, -(m.y - o.merc.y) / o.scale);
  }

  /** MultiPolygon → THREE.Shapes (outer + holes), skipping degenerate rings. */
  private shapes(mp: MultiPolygonLngLat): THREE.Shape[] {
    const out: THREE.Shape[] = [];
    for (const poly of mp) {
      const outer = poly[0] ? openRing(poly[0]) : [];
      if (outer.length < 3) continue;
      const shape = new THREE.Shape(outer.map((p) => this.toLocal(p)));
      for (let i = 1; i < poly.length; i++) {
        const h = openRing(poly[i]!);
        if (h.length < 3) continue;
        shape.holes.push(new THREE.Path(h.map((p) => this.toLocal(p))));
      }
      if (Math.abs(THREE.ShapeUtils.area(shape.getPoints())) < 1e-4) continue;
      out.push(shape);
    }
    return out;
  }

  private extrude(mp: MultiPolygonLngLat, z0: number, z1: number): THREE.ExtrudeGeometry | null {
    const depth = z1 - z0;
    if (!(depth > 0)) return null;
    const shapes = this.shapes(mp);
    if (!shapes.length) return null;
    const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: false, steps: 1, curveSegments: 1 });
    g.translate(0, 0, z0);
    return g;
  }

  private buildEnvelope() {
    this.clearGroup(this.envelopeGroup);
    const env = this.envelope;
    if (!env) return;
    // Consecutive storeys with an identical footprint are extruded as ONE block, so outlines appear only where
    // the envelope actually changes (base, each step of the 2:1 plane, top). Geometry is unchanged — each
    // storey's exact MultiPolygon is still what gets extruded — but 30 identical rings no longer read as hatching.
    const key = (mp: MultiPolygonLngLat) => JSON.stringify(mp, (_k, v) => (typeof v === 'number' ? Math.round(v * 1e7) : v));
    let i = 0;
    while (i < env.storeys.length) {
      const s = env.storeys[i]!;
      if (!s.geometry.length) {
        i++;
        continue;
      }
      const k = key(s.geometry);
      let j = i;
      while (j + 1 < env.storeys.length && env.storeys[j + 1]!.geometry.length && key(env.storeys[j + 1]!.geometry) === k) j++;
      const g = this.extrude(s.geometry, s.zBottomM, env.storeys[j]!.zTopM);
      if (g) {
        // ExtrudeGeometry groups: 0 = caps, 1 = side walls.
        const mesh = new THREE.Mesh(g, [this.mats.envCap, this.mats.envFill]);
        mesh.renderOrder = 2;
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), this.mats.envEdge);
        edges.renderOrder = 3;
        mesh.name = edges.name = `envelope-storeys-${s.index}-${env.storeys[j]!.index}`;
        this.envelopeGroup.add(mesh, edges);
      }
      i = j + 1;
    }
  }

  private buildDesign() {
    this.clearGroup(this.designGroup);
    const d = this.design;
    if (!d) return;
    for (const s of d.storeys) {
      if (!s.geometry.length) continue;
      const g = this.extrude(s.geometry, s.zBottomM, s.zTopM);
      if (!g) continue;
      const below = s.zTopM <= 0;
      if (below) {
        // Basements are drawn as dashed outlines only: a solid mesh would show through the ground plane.
        const l = new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), this.mats.basementEdge);
        l.computeLineDistances();
        this.designGroup.add(l);
        g.dispose();
        continue;
      }
      const mesh = new THREE.Mesh(g, this.mats.design.get(s.use) ?? this.mats.design.get('residential')!);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), this.mats.designEdge);
      // Several records may share one storey (e.g. rear parking + front residential): each is its own
      // non-overlapping extrusion, and its outline draws the seam between them.
      mesh.renderOrder = 0;
      edges.renderOrder = 1;
      mesh.name = edges.name = `design-storey-${s.index}-${s.use}`;
      this.designGroup.add(mesh, edges);
    }
  }
}

function firstPoint(env: Envelope | null): LngLat | null {
  for (const s of env?.storeys ?? []) for (const poly of s.geometry) for (const ring of poly) if (ring[0]) return ring[0];
  return null;
}
function firstPointDesign(d: Design | null): LngLat | null {
  for (const s of d?.storeys ?? []) for (const poly of s.geometry) for (const ring of poly) if (ring[0]) return ring[0];
  return null;
}
