import { SoundType } from '../types';

export const playSound = (type: SoundType) => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;

    if (type === 'drop') {
      // Water drop effect: Sine wave with rapid downward pitch bend
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.2);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.5, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'chime') {
      // Soft chime effect: Triangle wave with slow decay
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now); // A5 note
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.05); // Soft attack
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.0); // Long decay
      
      osc.start(now);
      osc.stop(now + 2.0);
    }
  } catch (e) {
    console.error("Audio playback failed", e);
  }
};