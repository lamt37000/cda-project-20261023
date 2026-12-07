export type Course = {
  id: number;
  code: string;
  name: string;
  description: string;
  maxCapacity: number;
  durationMinutes: number;
  tags: string[];
  isActive: boolean;
};
