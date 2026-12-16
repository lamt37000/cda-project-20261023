import { inject, Service } from '@angular/core';
import {
  EquipmentMaintenance,
  EquipmentMaintenanceCorrection,
  EquipmentMaintenanceInput,
  SelectOption,
} from '../../../models/equipment.models';
import { MAINTENANCE_STATUS_CODES } from '../../../models/person.models';
import { SqlDatabase } from '../sql/sql-database';
import { EquipmentMaintenanceService } from './equipment-maintenance.service';
import { moveUnitToRoom, setUnitStatus } from './equipment-unit-rules';

@Service()
export class EquipmentMaintenanceSqlService extends EquipmentMaintenanceService {
  private readonly database = inject(SqlDatabase);

  getTechnicians(): Promise<SelectOption[]> {
    // Active persons whose status is "Réparateur" or "Dépanneur", e.g. "Bastien Roux (Réparateur)".
    return this.database.query<SelectOption>(
      `SELECT p.id, p.first_name || ' ' || p.last_name || ' (' || s.name || ')' AS label
         FROM persons p
         JOIN statuses s ON s.id = p.status_id
        WHERE p.is_active = 1 AND s.domain = 'PERSON' AND s.code IN (?, ?)
        ORDER BY p.last_name, p.first_name`,
      [...MAINTENANCE_STATUS_CODES],
    );
  }

  getHistory(unitId: number): Promise<EquipmentMaintenance[]> {
    return this.database.query<EquipmentMaintenance>(
      `SELECT m.id, m.maintenance_date AS date, m.description, m.person_id AS personId,
              p.first_name || ' ' || p.last_name AS personName,
              m.cost, s.code AS statusAfter
         FROM equipment_maintenance m
         JOIN persons p ON p.id = m.person_id
         JOIN equipment_statuses s ON s.id = m.equipment_status_id
        WHERE m.equipment_unit_id = ?
        ORDER BY m.maintenance_date DESC, m.id DESC`,
      [unitId],
    );
  }

  create(data: EquipmentMaintenanceInput): Promise<void> {
    return this.database.transaction(async () => {
      await this.database.run(
        `INSERT INTO equipment_maintenance
           (equipment_unit_id, maintenance_date, description, person_id, cost,
            equipment_status_id, created_at)
         VALUES (?, ?, ?, ?, ?, (SELECT id FROM equipment_statuses WHERE code = ?), ?)`,
        [
          data.unitId,
          data.date,
          data.description,
          data.personId,
          data.cost,
          data.statusAfter,
          new Date().toISOString(),
        ],
      );
      // The unit takes the state found by the maintenance worker.
      await setUnitStatus(this.database, data.unitId, data.statusAfter);
      if (data.statusAfter === 'BROKEN') {
        // Still broken after the maintenance: it cannot be repaired, it leaves its room.
        await moveUnitToRoom(this.database, data.unitId, null);
      }
    });
  }

  async update(
    id: number,
    { date, personId, cost, description }: EquipmentMaintenanceCorrection,
  ): Promise<void> {
    // The state after the maintenance is not changed: the unit keeps its state.
    await this.database.run(
      `UPDATE equipment_maintenance
          SET maintenance_date = ?, person_id = ?, cost = ?, description = ?
        WHERE id = ?`,
      [date, personId, cost, description, id],
    );
  }
}
