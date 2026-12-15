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
    type: 'CARDIO',
  },
  {
    id: 2,
    code: 'MAT-02',
    name: 'Rameur',
    description: 'Rameur à résistance magnétique.',
    reference: 'RM-450',
    type: 'CARDIO',
  },
  {
    id: 3,
    code: 'MAT-03',
    name: 'Kettlebell',
    description: 'Kettlebell en fonte de 12 kg.',
    reference: 'KB-12',
    type: 'STRENGTH',
  },
  {
    id: 4,
    code: 'MAT-04',
    name: 'Corde à sauter',
    description: 'Corde à sauter réglable.',
    reference: 'CS-01',
    type: 'ACCESSORY',
  },
  {
    id: 5,
    code: 'MAT-05',
    name: 'Tapis de yoga',
    description: 'Tapis antidérapant.',
    reference: 'TY-10',
    type: 'ACCESSORY',
  },
  {
    id: 6,
    code: 'MAT-06',
    name: 'Banc de musculation',
    description: 'Banc réglable.',
    reference: 'BM-300',
    type: 'STRENGTH',
  },
];

@Service()
export class EquipmentMock extends MockCrud<Equipment> {
  constructor() {
    super(EQUIPMENT);
  }
}
