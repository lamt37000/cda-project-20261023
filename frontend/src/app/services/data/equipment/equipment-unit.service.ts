import {
  EquipmentUnit,
  EquipmentUnitInput,
  EquipmentUnitsInput,
  SelectOption,
} from '../../../models/equipment.models';

/** Thrown by `update` when another unit already uses the serial number (case ignored). */
export class DuplicateSerialNumberError extends Error {
  constructor(readonly serialNumber: string) {
    super(`Serial number ${serialNumber} is already used`);
    this.name = 'DuplicateSerialNumberError';
  }
}

/** Thrown by `delete` when the unit has a maintenance history. */
export class UnitInUseError extends Error {
  constructor(readonly id: number) {
    super(`Unit ${id} has maintenance`);
    this.name = 'UnitInUseError';
  }
}

/**
 * Units (exemplaires) of an equipment: one row per machine or accessory, with its state and room.
 * `provideSqlData()` / `provideApiData()` choose the implementation.
 */
export abstract class EquipmentUnitService {
  /** The active rooms, sorted by label, for the room selector. */
  abstract getRooms(): Promise<SelectOption[]>;
  /** The units of the equipment, sorted by serial number, with the room where they are now. */
  abstract getUnits(equipmentId: number): Promise<EquipmentUnit[]>;
  /**
   * Adds `count` units. Their serial numbers are the reference of the equipment (its code when
   * it has none) and a number that follows the last one: `BM-300-005`, `BM-300-006`...
   */
  abstract createUnits(data: EquipmentUnitsInput): Promise<void>;
  /**
   * Changes the serial number, state, purchase date and room of the unit. Changing the state does
   * not move the unit. Rejects with `DuplicateSerialNumberError` when the number is already used.
   */
  abstract update(unitId: number, data: EquipmentUnitInput): Promise<void>;
  /** Rejects with `UnitInUseError` when the unit has a maintenance history. */
  abstract delete(unitId: number): Promise<void>;
}
