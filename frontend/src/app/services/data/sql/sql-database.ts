import { inject, InjectionToken, Service } from '@angular/core';
import initSqlJs, { Database, SqlValue } from 'sql.js';

export type SqlDatabaseConfig = {
  /** URL of `sql-wasm.wasm`. */
  wasmUrl: string;
  /** URL of the SQL dump that creates and seeds the database. */
  dumpUrl: string;
};

export const SQL_DATABASE_CONFIG = new InjectionToken<SqlDatabaseConfig>('SQL_DATABASE_CONFIG', {
  providedIn: 'root',
  factory: () => ({ wasmUrl: 'sql-wasm.wasm', dumpUrl: 'db/dump.sql' }),
});

/**
 * SQLite database (sql.js) living in the browser, built from the SQL dump on first use.
 * Always pass values through `params` (`?` placeholders), never concatenate them in `sql`.
 * The database is in memory: a page reload rebuilds it from the dump.
 */
@Service()
export class SqlDatabase {
  private readonly config = inject(SQL_DATABASE_CONFIG);
  private database: Promise<Database> | undefined;

  async query<T>(sql: string, params: SqlValue[] = []): Promise<T[]> {
    const statement = (await this.open()).prepare(sql);
    try {
      statement.bind(params);
      const rows: T[] = [];
      while (statement.step()) {
        rows.push(statement.getAsObject() as T);
      }
      return rows;
    } finally {
      statement.free();
    }
  }

  /** Runs a statement and returns the number of rows it changed. */
  async run(sql: string, params: SqlValue[] = []): Promise<number> {
    const database = await this.open();
    database.run(sql, params);
    return database.getRowsModified();
  }

  /**
   * Runs `work` in a transaction: committed when it resolves, rolled back when it rejects.
   * There is a single connection, so do not run unrelated queries while `work` is pending.
   */
  async transaction<T>(work: () => Promise<T>): Promise<T> {
    await this.run('BEGIN');
    try {
      const result = await work();
      await this.run('COMMIT');
      return result;
    } catch (error) {
      await this.run('ROLLBACK');
      throw error;
    }
  }

  private open(): Promise<Database> {
    this.database ??= this.load();
    return this.database;
  }

  private async load(): Promise<Database> {
    const { wasmUrl, dumpUrl } = this.config;
    const [SQL, dump] = await Promise.all([
      initSqlJs({ locateFile: () => wasmUrl }),
      fetch(dumpUrl).then((response) => {
        if (!response.ok) {
          throw new Error(`Cannot load SQL dump ${dumpUrl}: ${response.status}`);
        }
        return response.text();
      }),
    ]);
    const database = new SQL.Database();
    database.run('PRAGMA foreign_keys = ON');
    database.exec(dump);
    return database;
  }
}
