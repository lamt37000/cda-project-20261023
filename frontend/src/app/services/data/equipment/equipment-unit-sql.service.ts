import { inject, Service } from '@angular/core';
import {
  EquipmentUnit,
  EquipmentUnitInput,
  EquipmentUnitsInput,
  SelectOption,
} from '../../../models/equipment.models';
import { SqlDatabase } from '../sql/sql-database';
import { moveUnitToRoom, setUnitStatus } from './equipment-unit-rules';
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
    count,
    status,
    purchaseDate,
    roomId,
  }: EquipmentUnitsInput): Promise<void> {
    return this.database.transaction(async () => {
      // The serial numbers start with the reference of the equipment (its code when it has none).
      const [{ prefix }] = await this.database.query<{ prefix: string }>(
        "SELECT COALESCE(NULLIF(reference, ''), code) AS prefix FROM equipment WHERE id = ?",
        [equipmentId],
      );
      let number = await this.lastSerialNumber(equipmentId);
      for (let i = 0; i < count; i++) {
        number++;
        // BM-300 and 5 give BM-300-005.
        const serialNumber = `${prefix}-${String(number).padStart(3, '0')}`;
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
    { serialNumber, status, purchaseDate, roomId }: EquipmentUnitInput,
  ): Promise<void> {
    return this.database.transaction(async () => {
      const [used] = await this.database.query<{ id: number }>(
        `SELECT id FROM equipment_units
          WHERE serial_number = ? COLLATE NOCASE AND id <> ? LIMIT 1`,
        [serialNumber, unitId],
      );
      if (used) {
        throw new DuplicateSerialNumberError(serialNumber);
      }
      await this.database.run(
        'UPDATE equipment_units SET serial_number = ?, purchase_date = ? WHERE id = ?',
        [serialNumber, purchaseDate, unitId],
      );
      await setUnitStatus(this.database, unitId, status);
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

  /** Highest number at the end of the serial numbers of the equipment (`BM-300-004` → 4), or 0. */
  private async lastSerialNumber(equipmentId: number): Promise<number> {
    const rows = await this.database.query<{ serialNumber: string }>(
      'SELECT serial_number AS serialNumber FROM equipment_units WHERE equipment_id = ?',
      [equipmentId],
    );
    const numbers = rows.map((row) => Number(row.serialNumber.split('-').pop()) || 0);
    return Math.max(0, ...numbers);
  }
}
