import { AppSettings } from './types';

export const ML_PER_SIP = 18;

export const DEFAULT_SETTINGS: AppSettings = {
  dailyGoal: 2000,
  reminderInterval: 60, // 1 hour
  startTime: "08:00",
  endTime: "22:00",
  notificationsEnabled: true,
  hapticEnabled: true,
  soundEnabled: true,
  soundType: 'drop',
  healthConnectEnabled: false,
};

export const STORAGE_KEYS = {
  SETTINGS: 'hydro_settings',
  LOGS: 'hydro_logs',
};