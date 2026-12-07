import { TestBed } from '@angular/core/testing';
import { EquipmentMock } from './equipment-mock';

describe('EquipmentMock', () => {
  let service: EquipmentMock;

  beforeEach(() => {
    service = TestBed.inject(EquipmentMock);
  });

  it('provides equipment', () => {
    expect(service.items().length).toBeGreaterThan(0);
    expect(service.getById(1)?.name).toBe('Tapis de course');
  });

  it('adds an equipment', () => {
    const before = service.items().length;

    service.add({
      code: 'MAT-99',
      name: 'Haltère',
      description: 'Haltère de 5 kg.',
      reference: 'HA-5',
      tags: ['force'],
      type: 'STRENGTH',
      status: 'GOOD',
      quantity: 10,
      purchaseDate: '2026-01-01',
      roomId: null,
    });

    expect(service.items().length).toBe(before + 1);
  });
});
