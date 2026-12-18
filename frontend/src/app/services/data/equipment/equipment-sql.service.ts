import { inject, Service } from '@angular/core';
import { SqlValue } from 'sql.js';
import {
  Equipment,
  EquipmentInput,
  EquipmentListItem,
  EquipmentSearch,
  EquipmentType,
} from '../../../models/equipment.models';
import { Page } from '../../../models/page.models';
import { SqlDatabase } from '../sql/sql-database';
import {
  DuplicateEquipmentCodeError,
  EquipmentInUseError,
  EquipmentService,
} from './equipment.service';

/** A row of `SELECT_EQUIPMENT`, as SQLite returns it. */
type EquipmentRow = {
  id: number;
  code: string;
  name: string;
  description: string | null;
  reference: string | null;
  type: EquipmentType;
};

/** A row of the list: the equipment and the number of its units in each state. */
type EquipmentListRow = EquipmentRow & {
  good: number;
  toRepair: number;
  broken: number;
};

// The type is stored as an id: the join returns its code.
const SELECT_EQUIPMENT = `
  SELECT e.id, e.code, e.name, e.description, e.reference, t.code AS type
    FROM equipment e
    JOIN equipment_types t ON t.id = e.equipment_type_id`;

// Same columns, plus the units counted by state (0 when the equipment has no unit).
const SELECT_EQUIPMENT_LIST = `
  SELECT e.id, e.code, e.name, e.description, e.reference, t.code AS type,
         COUNT(CASE WHEN s.code = 'GOOD' THEN 1 END) AS good,
         COUNT(CASE WHEN s.code = 'TO_REPAIR' THEN 1 END) AS toRepair,
         COUNT(CASE WHEN s.code = 'BROKEN' THEN 1 END) AS broken
    FROM equipment e
    JOIN equipment_types t ON t.id = e.equipment_type_id
    LEFT JOIN equipment_units u ON u.equipment_id = e.id
    LEFT JOIN equipment_statuses s ON s.id = u.equipment_status_id`;

const TYPE_ID = '(SELECT id FROM equipment_types WHERE code = ?)';

/** Tables that point to an equipment: it cannot be deleted while one of them uses it. */
const TABLES_USING_EQUIPMENT = ['equipment_units', 'goals', 'session_history'];

@Service()
export class EquipmentSqlService extends EquipmentService {
  private readonly database = inject(SqlDatabase);

  async search({ query, page, pageSize }: EquipmentSearch): Promise<Page<EquipmentListItem>> {
    const { where, params } = buildFilter(query);
    const limit = Math.max(1, Math.floor(pageSize));
    const offset = (Math.max(1, Math.floor(page)) - 1) * limit;

    const [count] = await this.database.query<{ total: number }>(
      `SELECT COUNT(*) AS total FROM equipment e ${where}`,
      params,
    );
    const rows = await this.database.query<EquipmentListRow>(
      `${SELECT_EQUIPMENT_LIST} ${where} GROUP BY e.id ORDER BY e.code, e.id LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    return { items: rows.map(toListItem), total: count.total };
  }

  async getById(id: number): Promise<Equipment | undefined> {
    const [row] = await this.database.query<EquipmentRow>(`${SELECT_EQUIPMENT} WHERE e.id = ?`, [
      id,
    ]);
    return row && toEquipment(row);
  }

  create(data: EquipmentInput): Promise<Equipment> {
    return this.database.transaction(async () => {
      await this.assertCodeAvailable(data.code);
      await this.database.run(
        `INSERT INTO equipment
           (code, name, description, reference, equipment_type_id, created_at)
         VALUES (?, ?, ?, ?, ${TYPE_ID}, ?)`,
        [...toColumns(data), new Date().toISOString()],
      );
      const [{ id }] = await this.database.query<{ id: number }>(
        'SELECT last_insert_rowid() AS id',
      );
      return this.getExisting(id);
    });
  }

  update(id: number, data: EquipmentInput): Promise<Equipment> {
    return this.database.transaction(async () => {
      await this.assertCodeAvailable(data.code, id);
      await this.database.run(
        `UPDATE equipment
         SET code = ?, name = ?, description = ?, reference = ?,
             equipment_type_id = ${TYPE_ID}, updated_at = ?
         WHERE id = ?`,
        [...toColumns(data), new Date().toISOString(), id],
      );
      return this.getExisting(id);
    });
  }

  async delete(id: number): Promise<void> {
    for (const table of TABLES_USING_EQUIPMENT) {
      const [used] = await this.database.query<{ id: number }>(
        `SELECT id FROM ${table} WHERE equipment_id = ? LIMIT 1`,
        [id],
      );
      if (used) {
        throw new EquipmentInUseError(id);
      }
    }
    await this.database.run('DELETE FROM equipment WHERE id = ?', [id]);
  }

  /** The unique constraint is case sensitive: `mat-01` must not coexist with `MAT-01`. */
  private async assertCodeAvailable(code: string, exceptId: number | null = null): Promise<void> {
    const [used] = await this.database.query<{ id: number }>(
      'SELECT id FROM equipment WHERE code = ? COLLATE NOCASE AND id IS NOT ? LIMIT 1',
      [code, exceptId],
    );
    if (used) {
      throw new DuplicateEquipmentCodeError(code);
    }
  }

  private async getExisting(id: number): Promise<Equipment> {
    const equipment = await this.getById(id);
    if (!equipment) {
      throw new Error(`Equipment ${id} not found`);
    }
    return equipment;
  }
}

/**
 * Builds the `WHERE` clause of `search` and its `?` values.
 * The text is looked for in the code, the name, the reference and the serial numbers of the units:
 * `BM300-1905-061` finds the « Banc de musculation ».
 */
function buildFilter(query: string | undefined): { where: string; params: SqlValue[] } {
  const text = query?.trim();
  if (!text) {
    return { where: '', params: [] };
  }
  return {
    where: `WHERE (e.code LIKE ? OR e.name LIKE ? OR e.reference LIKE ?
             OR EXISTS (SELECT 1 FROM equipment_units su
                         WHERE su.equipment_id = e.id AND su.serial_number LIKE ?))`,
    params: [`%${text}%`, `%${text}%`, `%${text}%`, `%${text}%`],
  };
}

/** Values of the INSERT / UPDATE, in the order of their columns. Empty texts are stored as NULL. */
function toColumns(data: EquipmentInput): SqlValue[] {
  return [data.code, data.name, data.description || null, data.reference || null, data.type];
}

function toEquipment(row: EquipmentRow): Equipment {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description ?? '',
    reference: row.reference ?? '',
    type: row.type,
  };
}

function toListItem(row: EquipmentListRow): EquipmentListItem {
  return {
    ...toEquipment(row),
    quantity: row.good + row.toRepair + row.broken,
    statusCounts: { GOOD: row.good, TO_REPAIR: row.toRepair, BROKEN: row.broken },
  };
}
