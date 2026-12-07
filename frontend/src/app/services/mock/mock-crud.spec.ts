import { MockCrud } from './mock-crud';

type Item = {
  id: number;
  name: string;
};

class ItemMock extends MockCrud<Item> {
  constructor() {
    super([
      { id: 1, name: 'one' },
      { id: 2, name: 'two' },
    ]);
  }
}

describe('MockCrud', () => {
  let mock: ItemMock;

  beforeEach(() => {
    mock = new ItemMock();
  });

  it('finds an item by id', () => {
    expect(mock.getById(2)?.name).toBe('two');
    expect(mock.getById(99)).toBeUndefined();
  });

  it('adds an item with the next id', () => {
    const created = mock.add({ name: 'three' });

    expect(created.id).toBe(3);
    expect(mock.items().length).toBe(3);
  });

  it('updates an item', () => {
    mock.update({ id: 1, name: 'updated' });

    expect(mock.getById(1)?.name).toBe('updated');
  });

  it('removes an item', () => {
    mock.remove(1);

    expect(mock.items().map((item) => item.id)).toEqual([2]);
  });
});
