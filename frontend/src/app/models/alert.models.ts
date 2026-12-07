export type AlertLevel = 'INFO' | 'WARNING';

export type Alert = {
  id: number;
  level: AlertLevel;
  message: string;
};
