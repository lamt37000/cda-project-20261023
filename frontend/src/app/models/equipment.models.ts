export type EquipmentType = 'CARDIO' | 'STRENGTH' | 'ACCESSORY';
export type EquipmentStatus = 'GOOD' | 'TO_REPAIR' | 'OUT_OF_ORDER';

export type Equipment = {
  id: number;
  code: string;
  name: string;
  description: string;
  reference: string;
  tags: string[];
  type: EquipmentType;
  status: EquipmentStatus;
  quantity: number;
  purchaseDate: string;
  roomId: number | null;
};

export const EQUIPMENT_TYPE_LABELS: Record<EquipmentType, string> = {
  CARDIO: 'Cardio',
  STRENGTH: 'Force',
  ACCESSORY: 'Accessoire',
};

export const EQUIPMENT_STATUS_LABELS: Record<EquipmentStatus, string> = {
  GOOD: 'Bon',
  TO_REPAIR: 'À réparer',
  OUT_OF_ORDER: 'Hors service',
};
