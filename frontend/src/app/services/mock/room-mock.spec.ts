import { TestBed } from '@angular/core/testing';
import { RoomMock } from './room-mock';

describe('RoomMock', () => {
  let service: RoomMock;

  beforeEach(() => {
    service = TestBed.inject(RoomMock);
  });

  it('provides rooms', () => {
    expect(service.items().length).toBeGreaterThan(0);
    expect(service.getById(1)?.label).toBe('Salle 1');
  });

  it('updates a room', () => {
    const room = service.getById(1)!;

    service.update({ ...room, capacity: 20 });

    expect(service.getById(1)?.capacity).toBe(20);
  });
});
