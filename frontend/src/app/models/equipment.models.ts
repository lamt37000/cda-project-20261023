/** Codes of the `equipment_types` table. */
export type EquipmentType = 'CARDIO' | 'STRENGTH' | 'ACCESSORY';
/** Codes of the `equipment_statuses` table. */
export type EquipmentStatus = 'GOOD' | 'TO_REPAIR' | 'BROKEN';

/**
 * Un matériel = un modèle (« Banc de musculation »). Ses exemplaires sont des `EquipmentUnit`.
 * Maquette Figma « #42 / #43 Matériel ».
 */
export type Equipment = {
  id: number;
  code: string;
  name: string;
  description: string;
  reference: string;
  type: EquipmentType;
};

/** Data sent to create or update an equipment. */
export type EquipmentInput = Omit<Equipment, 'id'>;

/** A line of the equipment list: the equipment and the number of its units in each state. */
export type EquipmentListItem = Equipment & {
  /** Number of units. */
  quantity: number;
  statusCounts: Record<EquipmentStatus, number>;
};

export type EquipmentSearch = {
  /** Text looked for in the code, the name and the reference. */
  query?: string;
  /** 1-based page number. */
  page: number;
  pageSize: number;
};

export const EQUIPMENT_TYPE_LABELS: Record<EquipmentType, string> = {
  CARDIO: 'Cardio',
  STRENGTH: 'Force',
  ACCESSORY: 'Accessoire',
};

export const EQUIPMENT_STATUS_LABELS: Record<EquipmentStatus, string> = {
  GOOD: 'Bon',
  TO_REPAIR: 'À réparer',
  BROKEN: 'Hors service',
};

/** An item of a `<select>`: a room or a person. */
export type SelectOption = {
  id: number;
  label: string;
};

/** One machine or accessory (table `equipment_units`). */
export type EquipmentUnit = {
  id: number;
  equipmentId: number;
  /** Unique, e.g. `BM300-1905-061`. */
  serialNumber: string;
  status: EquipmentStatus;
  /** ISO date (`2024-02-10`), or `null` when unknown. */
  purchaseDate: string | null;
  /** Room where the unit is now, or `null` when it is in no room. */
  roomId: number | null;
  roomLabel: string | null;
};

/** Data sent to add several units at once: one unit per serial number. */
export type EquipmentUnitsInput = {
  equipmentId: number;
  /** Serial numbers written on the machines, unique. */
  serialNumbers: string[];
  status: EquipmentStatus;
  purchaseDate: string | null;
  roomId: number | null;
};

/**
 * Data sent to update a unit. The state is not in it: it changes only with a maintenance,
 * so that the history tells why a unit is in its state.
 */
export type EquipmentUnitInput = Pick<EquipmentUnit, 'serialNumber' | 'purchaseDate' | 'roomId'>;

/** One maintenance (table `equipment_maintenance`) done on a unit. */
export type EquipmentMaintenance = {
  id: number;
  /** ISO date (`2026-06-15`). */
  date: string;
  description: string;
  /** Person who did the maintenance: a « Réparateur » or a « Dépanneur » (table `statuses`). */
  personId: number;
  personName: string;
  /** Cost in euros, or `null` when free or unknown. */
  cost: number | null;
  /** State of the unit after the maintenance. */
  statusAfter: EquipmentStatus;
};

/**
 * Data sent to record a maintenance. The unit takes the state `statusAfter`;
 * when it is `BROKEN`, the unit also leaves its room.
 */
export type EquipmentMaintenanceInput = Omit<EquipmentMaintenance, 'id' | 'personName'> & {
  unitId: number;
};

/**
 * Data sent to correct a maintenance typed with a mistake. The state after the maintenance is not
 * in it: to change the state of the unit, record a new maintenance.
 */
export type EquipmentMaintenanceCorrection = Pick<
  EquipmentMaintenance,
  'date' | 'personId' | 'cost' | 'description'
>;

/** Colour of the badge of each state (tones of the `DataTable`). */
export const EQUIPMENT_STATUS_TONES: Record<EquipmentStatus, 'success' | 'warning' | 'danger'> = {
  GOOD: 'success',
  TO_REPAIR: 'warning',
  BROKEN: 'danger',
};

/** Options of the type and state selectors, in the order of the label tables. */
export const EQUIPMENT_TYPE_OPTIONS = toOptions(EQUIPMENT_TYPE_LABELS);
export const EQUIPMENT_STATUS_OPTIONS = toOptions(EQUIPMENT_STATUS_LABELS);

/** `{ value, label }` pairs of a label table, for the options of a `<select>`. */
function toOptions<T extends string>(labels: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}
