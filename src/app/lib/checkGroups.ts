import type { CheckResult, RuleDisplay } from '../../contracts/engine';

export type CheckGroup = RuleDisplay['group'] | 'other';

const BY_ID: Record<string, CheckGroup> = {
  // canonical engine ids (coordinator, 3 Dec)
  open_space: 'capacity',
  permeable: 'environment',
  highrise_classification: 'envelope',
  highrise_access: 'access',
  fire_road: 'access',
  parking: 'parking',
  eia: 'environment',
  deed_area: 'capacity',
  rules_disabled: 'other',
  // spec/rules-spec.ts names
  use_permitted: 'zoning',
  zone_split_review: 'zoning',
  area_ordinances: 'zoning',
  far: 'capacity',
  osr_open_space: 'capacity',
  building_control_open_space: 'capacity',
  deed_area_match: 'capacity',
  envelope_containment: 'envelope',
  bma_frontage_facade: 'envelope',
  highrise_access_frontage: 'access',
  fire_road_6m: 'access',
  parking_count: 'parking',
  permeable_area: 'environment',
  eia_trigger: 'environment',
};

/** The contract's CheckResult has no group; derive it from the id (with keyword fallback for new checks). */
export function groupOfCheck(c: CheckResult): CheckGroup {
  const g = BY_ID[c.id];
  if (g) return g;
  const id = c.id.toLowerCase();
  if (/zone|use|ordinance/.test(id)) return 'zoning';
  if (/envelope|setback|plane|facade|height/.test(id)) return 'envelope';
  if (/far|open|osr|area|gfa/.test(id)) return 'capacity';
  if (/access|road|fire|frontage/.test(id)) return 'access';
  if (/park/.test(id)) return 'parking';
  if (/eia|perme|green|env/.test(id)) return 'environment';
  return 'other';
}

export const CHECK_GROUP_ORDER: { id: CheckGroup; label: string }[] = [
  { id: 'zoning', label: 'Zoning' },
  { id: 'envelope', label: 'Envelope' },
  { id: 'capacity', label: 'Capacity' },
  { id: 'access', label: 'Access' },
  { id: 'parking', label: 'Parking' },
  { id: 'environment', label: 'Environment' },
  { id: 'other', label: 'Other' },
];
