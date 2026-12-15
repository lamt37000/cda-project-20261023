import {
  Equipment,
  EquipmentInput,
  EquipmentListItem,
  EquipmentSearch,
} from '../../../models/equipment.models';
import { Page } from '../../../models/page.models';

/** Thrown by `create` / `update` when another equipment already uses the code (case ignored). */
export class DuplicateEquipmentCodeError extends Error {
  constructor(readonly code: string) {
    super(`Equipment code ${code} is already used`);
    this.name = 'DuplicateEquipmentCodeError';
  }
}

/** Thrown by `delete` when the equipment still has units, goals or activities. */
export class EquipmentInUseError extends Error {
  constructor(readonly id: number) {
    super(`Equipment ${id} is in use`);
    this.name = 'EquipmentInUseError';
  }
}

/**
 * Equipment (matériel) data access: the models of equipment. Their units are managed by
 * `EquipmentUnitService`. `provideSqlData()` / `provideApiData()` choose the implementation.
 */
export abstract class EquipmentService {
  /** One page of the equipment matching `criteria`, sorted by code, with the total count. */
  abstract search(criteria: EquipmentSearch): Promise<Page<EquipmentListItem>>;
  abstract getById(id: number): Promise<Equipment | undefined>;
  /** Rejects with `DuplicateEquipmentCodeError` when the code is already used. */
  abstract create(data: EquipmentInput): Promise<Equipment>;
  /** Rejects with `DuplicateEquipmentCodeError` like `create`. */
  abstract update(id: number, data: EquipmentInput): Promise<Equipment>;
  /** Rejects with `EquipmentInUseError` when the equipment has units, goals or activities. */
  abstract delete(id: number): Promise<void>;
}
