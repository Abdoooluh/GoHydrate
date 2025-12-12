import { AppSettings, DailyLog } from '../types';
import { STORAGE_KEYS, DEFAULT_SETTINGS } from '../constants';

export const getStoredSettings = (): AppSettings => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return stored ? JSON.parse(stored) : DEFAULT_SETTINGS;
  } catch (e) {
    console.error("Failed to load settings", e);
    return DEFAULT_SETTINGS;
  }
};

export const saveStoredSettings = (settings: AppSettings): void => {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
};

export const getTodayLog = (): DailyLog => {
  const today = new Date().toISOString().split('T')[0];
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.LOGS);
    if (stored) {
      const logs: Record<string, DailyLog> = JSON.parse(stored);
      if (logs[today]) {
        return logs[today];
      }
    }
  } catch (e) {
    console.error("Failed to load logs", e);
  }
  return { date: today, totalMl: 0, totalSips: 0 };
};

export const saveTodayLog = (log: DailyLog): void => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.LOGS);
    const logs: Record<string, DailyLog> = stored ? JSON.parse(stored) : {};
    logs[log.date] = log;
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
  } catch (e) {
    console.error("Failed to save log", e);
  }
};