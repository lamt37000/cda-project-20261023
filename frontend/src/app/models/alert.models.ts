export type AlertLevel = 'INFO' | 'WARNING';

export type AlertCategory = 'MAINTENANCE' | 'SUBSCRIPTION_EXPIRING' | 'NEW_REGISTRATION';

export type Alert = {
  id: number;
  level: AlertLevel;
  category: AlertCategory;
  message: string;
};
