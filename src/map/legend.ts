/** Compact in-map legend: only lists what is currently drawn. */
import type { Design, EnvelopeRuleId, StoreyUse } from '../contracts/engine';
import { BUILDING_COLOURS, RULE_COLOURS, RULE_LABELS } from './style';
import { ENVELOPE_COLOUR, USE_COLOURS } from './three-layer';

const USE_LABELS: Record<StoreyUse, string> = {
  residential: 'Residential',
  hotel: 'Hotel',
  office: 'Office',
  lobby_amenity: 'Lobby / amenity',
  parking: 'Parking',
  plant: 'Plant / roof',
};

export interface LegendState {
  showContext: boolean;
  showEnvelope: boolean;
  design: Design | null;
  rules: EnvelopeRuleId[];
  showZoning: boolean;
}

export class Legend {
  private readonly el: HTMLDivElement;
  private last = '';

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'gm-legend';
    this.el.setAttribute('aria-label', 'Map legend');
    parent.appendChild(this.el);
  }

  update(s: LegendState) {
    const rows: string[] = [];
    if (s.showEnvelope) rows.push(sw(ENVELOPE_COLOUR, 'Allowed envelope (per storey)', 'envelope'));
    if (s.design) {
      const uses = [...new Set(s.design.storeys.filter((x) => x.zTopM > 0).map((x) => x.use))];
      for (const u of uses) rows.push(sw(USE_COLOURS[u], USE_LABELS[u], 'solid'));
      if (s.design.storeys.some((x) => x.zTopM <= 0)) rows.push(sw('#374151', 'Basement (outline)', 'dashed'));
    }
    for (const r of s.rules) rows.push(sw(RULE_COLOURS[r], RULE_LABELS[r], 'hatch'));
    if (s.showContext) {
      rows.push(sw(BUILDING_COLOURS.measured, 'Neighbour, height from OSM', 'solid'));
      rows.push(sw(BUILDING_COLOURS.estimated, 'Neighbour, height ESTIMATED', 'faint'));
    }
    if (s.showZoning) rows.push(sw('#8A5A2E', 'Zoning (BMA plan 2556)', 'dash'));
    const html = rows.join('');
    if (html === this.last) return;
    this.last = html;
    this.el.innerHTML = html;
    this.el.style.display = rows.length ? '' : 'none';
  }

  destroy() {
    this.el.remove();
  }
}

function sw(colour: string, label: string, kind: string): string {
  return `<div class="gm-legend-row"><span class="gm-sw gm-sw-${kind}" style="--c:${colour}"></span><span>${label}</span></div>`;
}
