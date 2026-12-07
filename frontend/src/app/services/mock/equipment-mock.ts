import { Service } from '@angular/core';
import { Equipment } from '../../models/equipment.models';
import { MockCrud } from './mock-crud';

const EQUIPMENT: Equipment[] = [
  {
    id: 1,
    code: 'MAT-01',
    name: 'Tapis de course',
    description: 'Tapis de course électrique.',
    reference: 'TC-2000',
    tags: ['cardio'],
    type: 'CARDIO',
    status: 'GOOD',
    quantity: 12,
    purchaseDate: '2024-02-10',
    roomId: 3,
  },
  {
    id: 2,
    code: 'MAT-02',
    name: 'Rameur',
    description: 'Rameur à résistance magnétique.',
    reference: 'RM-450',
    tags: ['cardio'],
    type: 'CARDIO',
    status: 'GOOD',
    quantity: 6,
    purchaseDate: '2024-03-18',
    roomId: 3,
  },
  {
    id: 3,
    code: 'MAT-03',
    name: 'Kettlebell',
    description: 'Kettlebell en fonte de 12 kg.',
    reference: 'KB-12',
    tags: ['force'],
    type: 'STRENGTH',
    status: 'GOOD',
    quantity: 20,
    purchaseDate: '2023-11-05',
    roomId: 1,
  },
  {
    id: 4,
    code: 'MAT-04',
    name: 'Corde à sauter',
    description: 'Corde à sauter réglable.',
    reference: 'CS-01',
    tags: ['cardio'],
    type: 'ACCESSORY',
    status: 'TO_REPAIR',
    quantity: 15,
    purchaseDate: '2023-09-21',
    roomId: 1,
  },
  {
    id: 5,
    code: 'MAT-05',
    name: 'Tapis de yoga',
    description: 'Tapis antidérapant.',
    reference: 'TY-10',
    tags: ['souplesse'],
    type: 'ACCESSORY',
    status: 'GOOD',
    quantity: 25,
    purchaseDate: '2024-06-01',
    roomId: 2,
  },
  {
    id: 6,
    code: 'MAT-06',
    name: 'Banc de musculation',
    description: 'Banc réglable.',
    reference: 'BM-300',
    tags: ['force'],
    type: 'STRENGTH',
    status: 'OUT_OF_ORDER',
    quantity: 4,
    purchaseDate: '2022-05-12',
    roomId: null,
  },
];

@Service()
export class EquipmentMock extends MockCrud<Equipment> {
  constructor() {
    super(EQUIPMENT);
  }
}
