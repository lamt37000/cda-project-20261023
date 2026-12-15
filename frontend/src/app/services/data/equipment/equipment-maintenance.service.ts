import {
  EquipmentMaintenance,
  EquipmentMaintenanceInput,
  SelectOption,
} from '../../../models/equipment.models';

/**
 * Maintenance history of the equipment units (table `equipment_maintenance`).
 * `provideSqlData()` / `provideApiData()` choose the implementation.
 */
export abstract class EquipmentMaintenanceService {
  /** The active persons with the status « Réparateur » or « Dépanneur », sorted by name. */
  abstract getTechnicians(): Promise<SelectOption[]>;
  /** The maintenance done on the unit, most recent first. */
  abstract getHistory(unitId: number): Promise<EquipmentMaintenance[]>;
  /** Records the maintenance and gives its `statusAfter` to the unit (BROKEN: it leaves its room). */
  abstract create(data: EquipmentMaintenanceInput): Promise<void>;
  abstract delete(id: number): Promise<void>;
}
