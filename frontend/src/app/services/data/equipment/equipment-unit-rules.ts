import { EquipmentStatus } from '../../../models/equipment.models';
import { SqlDatabase } from '../sql/sql-database';

/*
 * Rules on a unit shared by EquipmentUnitSqlService and EquipmentMaintenanceSqlService.
 * Call them inside a transaction (`database.transaction`).
 */

/** Today as `yyyy-MM-dd`, in the local time of the browser. */
const TODAY = "date('now', 'localtime')";

/** Only a maintenance changes the state of a unit: the history tells why it is in that state. */
export async function setUnitStatus(
  database: SqlDatabase,
  unitId: number,
  status: EquipmentStatus,
): Promise<void> {
  await database.run(
    `UPDATE equipment_units
        SET equipment_status_id = (SELECT id FROM equipment_statuses WHERE code = ?),
            updated_at = ?
      WHERE id = ?`,
    [status, new Date().toISOString(), unitId],
  );
}

/**
 * Moves the unit to `roomId`, or out of any room when `roomId` is `null`.
 * The rows of `room_equipment` are kept: the current one gets today as end date,
 * so the table tells where the unit has been.
 */
export async function moveUnitToRoom(
  database: SqlDatabase,
  unitId: number,
  roomId: number | null,
): Promise<void> {
  const [current] = await database.query<{ roomId: number }>(
    'SELECT room_id AS roomId FROM room_equipment WHERE equipment_unit_id = ? AND end_date IS NULL',
    [unitId],
  );
  if ((current?.roomId ?? null) === roomId) {
    return; // Already there.
  }
  if (current) {
    await database.run(
      `UPDATE room_equipment SET end_date = ${TODAY}
        WHERE equipment_unit_id = ? AND end_date IS NULL`,
      [unitId],
    );
  }
  if (roomId !== null) {
    await database.run(
      `INSERT INTO room_equipment (room_id, equipment_unit_id, start_date, created_at)
       VALUES (?, ?, ${TODAY}, ?)`,
      [roomId, unitId, new Date().toISOString()],
    );
  }
}
