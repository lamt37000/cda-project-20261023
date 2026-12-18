import {
  EquipmentStatus,
  EQUIPMENT_STATUS_LABELS,
  EQUIPMENT_STATUS_TONES,
} from '../../models/equipment.models';
import { DataTableTone, TONE_CLASSES } from '../../shared/ui/data-table/data-table';

/*
 * Badges of the states of the units, shared by the « Matériel » list and the page of an equipment.
 */

const STATUSES = Object.keys(EQUIPMENT_STATUS_LABELS) as EquipmentStatus[];

/** One badge per state that has units, e.g. `['3 Bon', '1 Hors service']`. */
export function statusBadges(counts: Record<EquipmentStatus, number>): string[] {
  return STATUSES.filter((status) => counts[status] > 0).map(
    (status) => `${counts[status]} ${EQUIPMENT_STATUS_LABELS[status]}`,
  );
}

/** Number of units in each state. */
export function countByStatus(
  units: { status: EquipmentStatus }[],
): Record<EquipmentStatus, number> {
  const counts: Record<EquipmentStatus, number> = { GOOD: 0, TO_REPAIR: 0, BROKEN: 0 };
  for (const unit of units) {
    counts[unit.status]++;
  }
  return counts;
}

/** Colour of a state from its label (« Bon », « 3 Bon »...): the label ends with the state. */
export function statusTone(label: string): DataTableTone {
  const status = STATUSES.find((s) => label.endsWith(EQUIPMENT_STATUS_LABELS[s])) ?? 'GOOD';
  return EQUIPMENT_STATUS_TONES[status];
}

/** Tailwind classes of the badge of a state (`badgeClass` of a `DataTable` column). */
export function statusBadgeClass(label: string): string {
  return TONE_CLASSES[statusTone(label)];
}
