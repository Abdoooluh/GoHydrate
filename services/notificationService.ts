import { AppSettings } from '../types';
import { playSound } from './audioService';

export const requestNotificationPermission = async (): Promise<boolean> => {
  try {
    if (!('Notification' in window)) {
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
  } catch (e) {
    console.warn("Notification permission request failed", e);
  }

  return false;
};

export const triggerAlarm = (settings: AppSettings) => {
  try {
    // 1. Visual Notification
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification("Hydration Time", {
          body: "Time to drink some water!",
          icon: '/favicon.ico',
          tag: 'hydration-reminder'
        });
      } catch (e) {
        console.error("Notification trigger failed", e);
      }
    }

    // 2. Haptic Feedback
    if (settings.hapticEnabled && navigator.vibrate) {
      // Distinct pattern: Pulse, short pause, Pulse
      navigator.vibrate([200, 100, 200]);
    }

    // 3. Audio
    if (settings.soundEnabled && settings.soundType) {
      playSound(settings.soundType);
    }
  } catch (e) {
    console.error("Alarm trigger failed", e);
  }
};