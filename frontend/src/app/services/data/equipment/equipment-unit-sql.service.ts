import { inject, Service } from '@angular/core';
import {
  EquipmentUnit,
  EquipmentUnitInput,
  EquipmentUnitsInput,
  SelectOption,
} from '../../../models/equipment.models';
import { SqlDatabase } from '../sql/sql-database';
import { moveUnitToRoom } from './equipment-unit-rules';
import {
  DuplicateSerialNumberError,
  EquipmentUnitService,
  UnitInUseError,
} from './equipment-unit.service';

// The room of a unit is its row of room_equipment without end date (none: in no room).
const SELECT_UNITS = `
  SELECT u.id, u.equipment_id AS equipmentId, u.serial_number AS serialNumber,
         s.code AS status, u.purchase_date AS purchaseDate,
         r.id AS roomId, r.label AS roomLabel
    FROM equipment_units u
    JOIN equipment_statuses s ON s.id = u.equipment_status_id
    LEFT JOIN room_equipment re ON re.equipment_unit_id = u.id AND re.end_date IS NULL
    LEFT JOIN rooms r ON r.id = re.room_id`;

const STATUS_ID = '(SELECT id FROM equipment_statuses WHERE code = ?)';

@Service()
export class EquipmentUnitSqlService extends EquipmentUnitService {
  private readonly database = inject(SqlDatabase);

  getRooms(): Promise<SelectOption[]> {
    return this.database.query<SelectOption>(
      'SELECT id, label FROM rooms WHERE is_active = 1 ORDER BY label',
    );
  }

  getUnits(equipmentId: number): Promise<EquipmentUnit[]> {
    return this.database.query<EquipmentUnit>(
      `${SELECT_UNITS} WHERE u.equipment_id = ? ORDER BY u.serial_number`,
      [equipmentId],
    );
  }

  createUnits({
    equipmentId,
    serialNumbers,
    status,
    purchaseDate,
    roomId,
  }: EquipmentUnitsInput): Promise<void> {
    return this.database.transaction(async () => {
      const added: string[] = [];
      for (const typed of serialNumbers) {
        const serialNumber = await this.checkSerialNumber(typed);
        // The same number twice in the list is refused like a number already in the database.
        if (added.some((other) => other.toLowerCase() === serialNumber.toLowerCase())) {
          throw new DuplicateSerialNumberError(serialNumber);
        }
        added.push(serialNumber);

        await this.database.run(
          `INSERT INTO equipment_units
             (equipment_id, serial_number, equipment_status_id, purchase_date, created_at)
           VALUES (?, ?, ${STATUS_ID}, ?, ?)`,
          [equipmentId, serialNumber, status, purchaseDate, new Date().toISOString()],
        );
        const [{ id }] = await this.database.query<{ id: number }>(
          'SELECT last_insert_rowid() AS id',
        );
        await moveUnitToRoom(this.database, id, roomId);
      }
    });
  }

  update(
    unitId: number,
    { serialNumber: typed, purchaseDate, roomId }: EquipmentUnitInput,
  ): Promise<void> {
    return this.database.transaction(async () => {
      const serialNumber = await this.checkSerialNumber(typed, unitId);
      await this.database.run(
        'UPDATE equipment_units SET serial_number = ?, purchase_date = ?, updated_at = ? WHERE id = ?',
        [serialNumber, purchaseDate, new Date().toISOString(), unitId],
      );
      await moveUnitToRoom(this.database, unitId, roomId);
    });
  }

  delete(unitId: number): Promise<void> {
    return this.database.transaction(async () => {
      const [maintenance] = await this.database.query<{ id: number }>(
        'SELECT id FROM equipment_maintenance WHERE equipment_unit_id = ? LIMIT 1',
        [unitId],
      );
      if (maintenance) {
        throw new UnitInUseError(unitId);
      }
      // The room history of the unit goes with it.
      await this.database.run('DELETE FROM room_equipment WHERE equipment_unit_id = ?', [unitId]);
      await this.database.run('DELETE FROM equipment_units WHERE id = ?', [unitId]);
    });
  }

  /**
   * Returns the serial number without the spaces around it. Rejects when it is empty, and with
   * `DuplicateSerialNumberError` when another unit uses it (case ignored).
   */
  private async checkSerialNumber(typed: string, exceptId: number | null = null): Promise<string> {
    const serialNumber = typed.trim();
    if (serialNumber === '') {
      throw new Error('The serial number is empty');
    }
    const [used] = await this.database.query<{ id: number }>(
      `SELECT id FROM equipment_units
        WHERE serial_number = ? COLLATE NOCASE AND id IS NOT ? LIMIT 1`,
      [serialNumber, exceptId],
    );
    if (used) {
      throw new DuplicateSerialNumberError(serialNumber);
    }
    return serialNumber;
  }
}
