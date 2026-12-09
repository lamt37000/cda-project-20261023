export type Entity = {
  id: number;
};

export interface CrudService<T extends Entity, C = Omit<T, 'id'>> {
  getAll(): Promise<T[]>;
  getById(id: number): Promise<T | undefined>;
  create(data: C): Promise<T>;
  update(id: number, changes: Partial<C>): Promise<T>;
  delete(id: number): Promise<void>;
}
