import { useState } from 'react';
import type { Design, Envelope } from '../../contracts/engine';
import { area, dist } from '../lib/format';
import { REGIME } from '../lib/labels';

/**
 * Section-style chart: each allowed storey is a horizontal bar (height on y, footprint area on x).
 * The selected design's above-ground storeys are overlaid as a stepped outline when it shares the regime.
 */
export function EnvelopeSummary({ env, design, landM2 }: { env: Envelope; design: Design | null; landM2: number | null }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 360;
  const H = 200;
  const padL = 34;
  const padB = 22;
  const padT = 16;
  const padR = 8;
  const storeys = env.storeys;
  const designStoreys = design && design.regime === env.regime ? design.storeys.filter((s) => s.index >= 0) : [];
  const maxZ = Math.max(env.maxHeightM, ...storeys.map((s) => s.zTopM), ...designStoreys.map((s) => s.zTopM), 25);
  const maxA = Math.max(landM2 ?? 0, ...storeys.map((s) => s.areaM2), ...designStoreys.map((s) => s.grossM2), 1);
  const x = (a: number) => padL + (a / maxA) * (W - padL - padR);
  const y = (z: number) => H - padB - (z / maxZ) * (H - padB - padT);
  const zStep = maxZ > 120 ? 40 : maxZ > 60 ? 20 : 10;
  const zTicks = Array.from({ length: Math.floor(maxZ / zStep) + 1 }, (_, i) => i * zStep);
  const aStep = niceStep(maxA / 3);
  const aTicks = Array.from({ length: Math.floor(maxA / aStep) + 1 }, (_, i) => i * aStep);

  const outline =
    designStoreys.length > 0
      ? designStoreys
          .map((s, i) => `${i === 0 ? 'M' : 'L'}${x(s.grossM2).toFixed(1)},${y(s.zBottomM).toFixed(1)} L${x(s.grossM2).toFixed(1)},${y(s.zTopM).toFixed(1)}`)
          .join(' ') + ` L${x(0)},${y(designStoreys[designStoreys.length - 1]!.zTopM).toFixed(1)}`
      : null;

  const h = hover != null ? storeys.find((s) => s.index === hover) : null;
  const hd = h ? designStoreys.find((s) => s.index === h.index) : null;

  return (
    <div className="envchart">
      <div className="row" style={{ gap: 12, fontSize: 'var(--fs-micro)', color: 'var(--ink-2)', marginBottom: 6, flexWrap: 'wrap' }}>
        <span className="row" style={{ gap: 6 }}>
          <span className="sw sw--envelope" /> Allowed footprint per storey
        </span>
        {outline && (
          <span className="row" style={{ gap: 6 }}>
            <span style={{ width: 14, height: 0, borderTop: '2px solid var(--ink)' }} /> {design!.name}
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${REGIME[env.regime].label} envelope: ${storeys.length} storeys up to ${dist(env.maxHeightM)}`} onMouseLeave={() => setHover(null)}>
        {zTicks.map((z) => (
          <g key={`z${z}`}>
            <line x1={padL} x2={W - padR} y1={y(z)} y2={y(z)} stroke="var(--line)" strokeWidth={z === 0 ? 1 : 0.5} />
            <text x={padL - 6} y={y(z) + 3} textAnchor="end" className="envchart-axis">
              {z}
            </text>
          </g>
        ))}
        {aTicks.map((a) => (
          <text key={`a${a}`} x={x(a)} y={H - 6} textAnchor={a === 0 ? 'start' : 'middle'} className="envchart-axis">
            {a >= 1000 ? `${(a / 1000).toLocaleString('en-GB')}k` : a}
          </text>
        ))}
        <text x={padL - 6} y={4} textAnchor="end" className="envchart-axis" dominantBaseline="hanging">
          m
        </text>
        <text x={W - padR} y={H - 6} textAnchor="end" className="envchart-axis">
          m²
        </text>
        {/* 23 m threshold */}
        {maxZ >= 23 && (
          <g>
            <line x1={padL} x2={W - padR} y1={y(23)} y2={y(23)} stroke="var(--unres)" strokeDasharray="4 3" strokeWidth={1} />
            <text x={W - padR} y={y(23) - 4} textAnchor="end" className="envchart-axis" style={{ fill: 'var(--unres)' }}>
              23 m high-rise threshold
            </text>
          </g>
        )}
        {landM2 != null && (
          <line x1={x(landM2)} x2={x(landM2)} y1={y(0)} y2={padT} stroke="var(--line-3)" strokeDasharray="2 3" strokeWidth={1}>
            <title>Plot area {area(landM2)}</title>
          </line>
        )}
        {storeys.map((s) => {
          const top = y(s.zTopM) + 1;
          const bottom = y(s.zBottomM) - 1;
          return (
            <g key={s.index} onMouseEnter={() => setHover(s.index)}>
              <rect x={padL} y={top - 1} width={W - padL - padR} height={Math.max(1, bottom - top + 2)} fill="transparent" />
              <rect
                x={padL}
                y={top}
                width={Math.max(1, x(s.areaM2) - padL)}
                height={Math.max(1, bottom - top)}
                rx={1.5}
                fill="var(--accent)"
                fillOpacity={hover === s.index ? 0.55 : 0.28}
              />
            </g>
          );
        })}
        {outline && <path d={outline} fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinejoin="round" pointerEvents="none" />}
      </svg>
      <div className="envchart-note tnum" aria-live="polite">
        {h ? (
          <>
            Storey {h.index + 1} · {dist(h.zBottomM)}–{dist(h.zTopM)} · allowed <b>{area(h.areaM2)}</b>
            {hd ? ` · design ${area(hd.grossM2)}` : ''}
          </>
        ) : (
          <>Hover a storey for its allowed area. Dashed vertical line: plot area.</>
        )}
      </div>
    </div>
  );
}

function niceStep(raw: number): number {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
  const n = raw / p;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
}
