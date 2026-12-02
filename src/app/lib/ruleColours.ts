import type { EnvelopeRuleId } from '../../contracts/engine';

/** Swatches for envelope-rule bands (UI legend). Kept muted so status colours stay the loudest thing on screen. */
export const RULE_COLOURS: Record<EnvelopeRuleId, string> = {
  road_setback: '#d98c4a',
  height_plane_2to1: '#c45a7a',
  boundary_openings: '#7c8fc4',
  bma_all_round_space: '#5aa39a',
  highrise_6m: '#8a6cc4',
  water_setback: '#4a95d9',
};
