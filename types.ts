export type SoundType = 'drop' | 'chime';

export interface AppSettings {
  dailyGoal: number; // in ml
  reminderInterval: number; // in minutes
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  notificationsEnabled: boolean;
  hapticEnabled: boolean;
  soundEnabled: boolean;
  soundType: SoundType;
  healthConnectEnabled: boolean;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  totalMl: number;
  totalSips: number;
}

export enum ViewState {
  HOME = 'HOME',
  SETTINGS = 'SETTINGS',
  SIP_ENTRY = 'SIP_ENTRY',
  REMINDER = 'REMINDER'
}

export interface ReminderStatus {
  isActive: boolean;
  nextReminder: number | null; // Timestamp
}