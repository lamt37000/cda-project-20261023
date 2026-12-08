export type Entity = {
  id: number;
};

/**
 * Data access contract shared by every implementation (SQL database in the browser,
 * REST API...). Components only inject a token typed with this contract, so the
 * implementation can be swapped in `app.config.ts` without touching them.
 */
export type CrudService<T extends Entity> = {
  getAll(): Promise<T[]>;
  /** Resolves `undefined` when no item matches. */
  getById(id: number): Promise<T | undefined>;
  /** Rejects when the item does not exist. */
  delete(id: number): Promise<void>;
};
