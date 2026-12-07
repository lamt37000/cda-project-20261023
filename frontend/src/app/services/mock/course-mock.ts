import { Service } from '@angular/core';
import { Course } from '../../models/course.models';
import { MockCrud } from './mock-crud';

const COURSES: Course[] = [
  {
    id: 1,
    code: 'CROSS',
    name: 'Cross training',
    description: 'Séance collective mêlant renforcement musculaire et cardio.',
    maxCapacity: 12,
    durationMinutes: 60,
    tags: ['Cardio', 'Force'],
    isActive: true,
  },
  {
    id: 2,
    code: 'CARDIO',
    name: 'Fitness Cardio',
    description:
      "Entraînement cardiovasculaire visant à améliorer l'endurance et brûler des calories.",
    maxCapacity: 20,
    durationMinutes: 45,
    tags: ['Cardio'],
    isActive: true,
  },
  {
    id: 3,
    code: 'MUSCU',
    name: 'Musculation',
    description: 'Séance de renforcement musculaire avec exercices adaptés à tous les niveaux.',
    maxCapacity: 15,
    durationMinutes: 60,
    tags: ['Force'],
    isActive: true,
  },
  {
    id: 4,
    code: 'YOGA',
    name: 'Yoga',
    description: "Séance axée sur la souplesse, la respiration, l'équilibre et la relaxation.",
    maxCapacity: 12,
    durationMinutes: 60,
    tags: ['Souplesse'],
    isActive: true,
  },
  {
    id: 5,
    code: 'ZUMBA',
    name: 'Zumba',
    description: 'Activité cardio dynamique combinant danse et mouvements fitness sur musique.',
    maxCapacity: 25,
    durationMinutes: 30,
    tags: ['Cardio'],
    isActive: true,
  },
  {
    id: 6,
    code: 'PILATES',
    name: 'Pilates',
    description: 'Travail des muscles profonds, de la posture et du gainage.',
    maxCapacity: 15,
    durationMinutes: 45,
    tags: ['Souplesse', 'Force'],
    isActive: false,
  },
];

@Service()
export class CourseMock extends MockCrud<Course> {
  constructor() {
    super(COURSES);
  }
}
