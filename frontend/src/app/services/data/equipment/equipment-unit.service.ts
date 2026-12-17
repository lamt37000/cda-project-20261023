import {
  EquipmentUnit,
  EquipmentUnitInput,
  EquipmentUnitsInput,
  SelectOption,
} from '../../../models/equipment.models';

/**
 * Thrown by `createUnits` / `update` when another unit already uses the serial number
 * (case ignored), or when the same number is given twice.
 */
export class DuplicateSerialNumberError extends Error {
  constructor(readonly serialNumber: string) {
    super(`Serial number ${serialNumber} is already used`);
    this.name = 'DuplicateSerialNumberError';
  }
}

/** Thrown by `createUnits` / `update` when a « Hors service » unit is put in a room. */
export class BrokenUnitInRoomError extends Error {
  constructor(readonly id: number) {
    super(`Unit ${id} is broken: it cannot be put in a room`);
    this.name = 'BrokenUnitInRoomError';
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
   * Adds one unit per serial number (the numbers written on the machines), all with the same state,
   * purchase date and room. Nothing is added when one number is already used
   * (`DuplicateSerialNumberError`), or when « Hors service » units are put in a room
   * (`BrokenUnitInRoomError`).
   */
  abstract createUnits(data: EquipmentUnitsInput): Promise<void>;
  /**
   * Changes the serial number, purchase date and room of the unit (its state changes only with a
   * maintenance). Rejects with `DuplicateSerialNumberError` when the number is already used, and
   * with `BrokenUnitInRoomError` when the unit is « Hors service » and a room is chosen.
   */
  abstract update(unitId: number, data: EquipmentUnitInput): Promise<void>;
  /** Rejects with `UnitInUseError` when the unit has a maintenance history. */
  abstract delete(unitId: number): Promise<void>;
}
