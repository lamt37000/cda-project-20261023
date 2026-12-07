import { Signal, signal } from '@angular/core';

export abstract class MockCrud<T extends { id: number }> {
  private readonly _items = signal<readonly T[]>([]);

  readonly items: Signal<readonly T[]> = this._items.asReadonly();

  protected constructor(initialItems: readonly T[]) {
    this._items.set(initialItems);
  }

  getById(id: number): T | undefined {
    return this._items().find((item) => item.id === id);
  }

  add(item: Omit<T, 'id'>): T {
    const id = Math.max(0, ...this._items().map((existing) => existing.id)) + 1;
    const created = { ...item, id } as T;
    this._items.update((items) => [...items, created]);
    return created;
  }

  update(item: T): void {
    this._items.update((items) =>
      items.map((existing) => (existing.id === item.id ? item : existing)),
    );
  }

  remove(id: number): void {
    this._items.update((items) => items.filter((item) => item.id !== id));
  }
}
