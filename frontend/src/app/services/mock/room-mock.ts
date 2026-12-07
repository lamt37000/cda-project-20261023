import { Service } from '@angular/core';
import { Room } from '../../models/room.models';
import { MockCrud } from './mock-crud';

const ROOMS: Room[] = [
  {
    id: 1,
    code: 'S1',
    label: 'Salle 1',
    description: 'Salle de cours collectifs.',
    capacity: 12,
    isActive: true,
  },
  {
    id: 2,
    code: 'S2',
    label: 'Salle 2',
    description: 'Salle de yoga et de pilates.',
    capacity: 15,
    isActive: true,
  },
  {
    id: 3,
    code: 'SP',
    label: 'Salle principale',
    description: 'Grande salle de musculation.',
    capacity: 30,
    isActive: true,
  },
  {
    id: 4,
    code: 'SZ',
    label: 'Salle Zen',
    description: 'Salle calme pour la relaxation.',
    capacity: 12,
    isActive: false,
  },
];

@Service()
export class RoomMock extends MockCrud<Room> {
  constructor() {
    super(ROOMS);
  }
}
