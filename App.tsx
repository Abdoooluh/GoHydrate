import React, { useState, useEffect, useRef } from 'react';
import { Settings, Plus, Minus, X, Check, Droplets, Activity, Volume2, VolumeX, Smartphone, Clock } from 'lucide-react';
import WearLayout from './components/WearLayout';
import CircularProgress from './components/CircularProgress';
import Button from './components/Button';
import { AppSettings, DailyLog, ViewState, ReminderStatus, SoundType } from './types';
import { ML_PER_SIP, DEFAULT_SETTINGS } from './constants';
import * as storage from './services/storageService';
import * as notifications from './services/notificationService';
import * as healthConnect from './services/healthConnectService';
import * as audio from './services/audioService';

const App: React.FC = () => {
  // State
  const [view, setView] = useState<ViewState>(ViewState.HOME);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [log, setLog] = useState<DailyLog>({ date: '', totalMl: 0, totalSips: 0 });
  const [tempSips, setTempSips] = useState(0);
  const [reminderStatus, setReminderStatus] = useState<ReminderStatus>({ isActive: false, nextReminder: null });
  
  // UI State for health connect sync feedback
  const [isSyncing, setIsSyncing] = useState(false);

  // Refs for timers
  const intervalRef = useRef<number | null>(null);

  // Initialize
  useEffect(() => {
    const loadedSettings = storage.getStoredSettings();
    // Merge with defaults to ensure new fields exist
    const mergedSettings = { ...DEFAULT_SETTINGS, ...loadedSettings };
    setSettings(mergedSettings);
    
    if (mergedSettings.notificationsEnabled) {
      notifications.requestNotificationPermission();
    }

    const todayLog = storage.getTodayLog();
    setLog(todayLog);

    scheduleNextReminder(mergedSettings);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // Update logic for next reminder
  const scheduleNextReminder = (currentSettings: AppSettings) => {
    const now = new Date();
    const [startH, startM] = currentSettings.startTime.split(':').map(Number);
    const [endH, endM] = currentSettings.endTime.split(':').map(Number);
    
    const startTime = new Date(now);
    startTime.setHours(startH, startM, 0, 0);
    
    const endTime = new Date(now);
    endTime.setHours(endH, endM, 0, 0);

    if (now > endTime) {
      const tomorrowStart = new Date(startTime);
      tomorrowStart.setDate(tomorrowStart.getDate() + 1);
      setReminderStatus({ isActive: true, nextReminder: tomorrowStart.getTime() });
      return;
    }

    if (now < startTime) {
      setReminderStatus({ isActive: true, nextReminder: startTime.getTime() });
      return;
    }

    const nextTime = now.getTime() + (currentSettings.reminderInterval * 60 * 1000);
    setReminderStatus({ isActive: true, nextReminder: nextTime });
  };

  // Timer Tick
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = window.setInterval(() => {
      const todayString = new Date().toISOString().split('T')[0];
      if (todayString !== log.date && log.date !== '') {
        setLog({ date: todayString, totalMl: 0, totalSips: 0 });
      }

      if (settings.notificationsEnabled && reminderStatus.nextReminder) {
        if (Date.now() >= reminderStatus.nextReminder) {
          triggerReminder();
        }
      }
    }, 10000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [reminderStatus, settings, log.date]);

  const triggerReminder = () => {
    notifications.triggerAlarm(settings);
    setView(ViewState.REMINDER);
    scheduleNextReminder(settings);
  };

  const saveSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    storage.saveStoredSettings(newSettings);
    scheduleNextReminder(newSettings);
  };

  const addSips = async (count: number) => {
    const mlAdded = count * ML_PER_SIP;
    const newLog = {
      ...log,
      totalSips: log.totalSips + count,
      totalMl: log.totalMl + mlAdded
    };
    setLog(newLog);
    storage.saveTodayLog(newLog);

    if (settings.healthConnectEnabled) {
      setIsSyncing(true);
      await healthConnect.logWaterIntake(mlAdded, Date.now());
      setIsSyncing(false);
    }

    setView(ViewState.HOME);
    setTempSips(0);
  };

  const toggleHealthConnect = async () => {
    if (!settings.healthConnectEnabled) {
      const granted = await healthConnect.requestHealthPermissions();
      if (granted) {
        saveSettings({ ...settings, healthConnectEnabled: true });
      }
    } else {
      saveSettings({ ...settings, healthConnectEnabled: false });
    }
  };

  const previewSound = (type: SoundType) => {
    audio.playSound(type);
    saveSettings({ ...settings, soundType: type, soundEnabled: true });
  };

  // --- Views ---

  const renderHome = () => {
    const percentage = Math.min(100, Math.round((log.totalMl / settings.dailyGoal) * 100));
    
    // Format next reminder time
    let nextReminderText = "--:--";
    if (reminderStatus.nextReminder) {
      nextReminderText = new Date(reminderStatus.nextReminder).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    return (
      <>
        <CircularProgress percentage={percentage} size={300} color="#3b82f6" />
        <div className="z-10 flex flex-col items-center justify-center h-full w-full animate-in fade-in duration-500 pb-2">
           
           <div className="flex flex-col items-center mb-1">
             <div className="flex items-baseline mt-2">
                <span className="text-5xl font-bold tracking-tighter text-blue-400">{log.totalMl}</span>
                <span className="text-sm text-gray-400 ml-1">ml</span>
             </div>
             
             <div className="text-xs text-gray-500 font-mono mb-2 flex items-center">
               {percentage}%
               {isSyncing && <Activity size={10} className="ml-1 animate-pulse text-green-500"/>}
             </div>
             
             {/* Next Reminder Indicator */}
             <div className="flex items-center space-x-1 text-blue-200/80 bg-blue-900/20 px-3 py-1 rounded-full mb-3 border border-blue-500/10">
                <Clock size={12} />
                <span className="text-[10px] font-medium uppercase tracking-wide">Next: {nextReminderText}</span>
             </div>
           </div>
           
           <Button 
             variant="primary" 
             onClick={() => { setTempSips(1); setView(ViewState.SIP_ENTRY); }}
             className="w-14 h-14 !p-0 rounded-full shadow-lg shadow-blue-500/20 mb-6 bg-blue-500 hover:bg-blue-400 border-2 border-blue-400/20"
           >
             <Plus size={28} strokeWidth={3} />
           </Button>

           <div className="absolute bottom-6">
             <Button 
                variant="ghost" 
                onClick={() => setView(ViewState.SETTINGS)} 
                icon={<Settings size={20} />} 
                className="opacity-50 hover:opacity-100 hover:bg-white/10 rounded-full w-10 h-10 !p-0" 
             />
           </div>
        </div>
      </>
    );
  };

  const renderSipEntry = () => (
    <div className="z-10 flex flex-col items-center justify-center h-full w-full animate-in zoom-in-95 duration-300 px-2 bg-black">
      <h2 className="text-sm font-medium text-blue-200 uppercase tracking-widest mb-4">Log Intake</h2>
      
      <div className="flex items-center justify-center w-full space-x-4 mb-6">
        <Button 
            variant="secondary" 
            onClick={() => setTempSips(Math.max(1, tempSips - 1))} 
            icon={<Minus size={20} />} 
            className="w-12 h-12 !p-0 rounded-full border-gray-700 bg-gray-800"
        />
        
        <div className="text-center w-24">
          <div className="text-5xl font-bold text-white">{tempSips}</div>
          <div className="text-[10px] text-gray-400 font-medium uppercase tracking-wider mt-1">~{tempSips * ML_PER_SIP} ml</div>
        </div>
        
        <Button 
            variant="secondary" 
            onClick={() => setTempSips(tempSips + 1)} 
            icon={<Plus size={20} />} 
            className="w-12 h-12 !p-0 rounded-full border-gray-700 bg-gray-800"
        />
      </div>

      <div className="flex space-x-3 w-full max-w-[220px] justify-center">
        <Button 
            variant="secondary" 
            onClick={() => setView(ViewState.HOME)} 
            className="w-12 h-12 !p-0 rounded-full bg-gray-900 border-red-900/30 text-red-400 hover:bg-red-900/20"
        >
           <X size={20} />
        </Button>
        <Button 
            variant="primary" 
            onClick={() => addSips(tempSips)} 
            className="flex-1 h-12 rounded-full flex items-center justify-center bg-blue-600 hover:bg-blue-500"
        >
          <Check size={18} className="mr-2" />
          <span className="font-bold">DONE</span>
        </Button>
      </div>
    </div>
  );

  const renderReminder = () => (
    <div className="z-10 flex flex-col items-center justify-center space-y-6 animate-in slide-in-from-bottom duration-500 w-full h-full bg-black p-4 text-center">
      <Droplets size={48} className="text-blue-500 animate-bounce" style={{ filter: 'drop-shadow(0 0 10px rgba(59, 130, 246, 0.5))' }} />
      <div className="space-y-1">
        <h2 className="text-xl font-bold tracking-tight">Thirsty?</h2>
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Time for a break</p>
      </div>
      
      <div className="flex space-x-3 w-full max-w-[200px] justify-center pt-2">
        <Button 
          variant="secondary" 
          onClick={() => {
            scheduleNextReminder(settings);
            setView(ViewState.HOME);
          }}
          className="flex-1 h-10 text-xs uppercase font-bold tracking-wider rounded-full"
        >
          Later
        </Button>
        <Button 
          variant="primary" 
          onClick={() => {
            setTempSips(1);
            setView(ViewState.SIP_ENTRY);
          }}
          className="flex-1 h-10 text-xs uppercase font-bold tracking-wider rounded-full"
        >
          Drink
        </Button>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="z-10 w-full h-full overflow-y-auto px-6 scrollbar-hide mask-image-linear">
      {/* Spacer to allow scrolling top elements into view on round screen */}
      <div className="h-12 w-full" />
      
      <div className="flex justify-between items-center mb-6 px-1">
        <h2 className="text-base font-bold text-gray-200 uppercase tracking-widest text-[10px]">Settings</h2>
        <Button 
            variant="ghost" 
            onClick={() => {saveSettings(settings); setView(ViewState.HOME)}} 
            icon={<Check size={16} />} 
            className="w-8 h-8 !p-0 bg-blue-600 text-white rounded-full hover:bg-blue-500" 
        />
      </div>

      <div className="space-y-5 pb-20">
        {/* Interval */}
        <div className="flex flex-col items-center space-y-2">
          <label className="text-[10px] text-gray-500 uppercase tracking-wider">Interval (min)</label>
          <div className="flex items-center justify-between bg-gray-900/80 border border-gray-800 rounded-full p-1.5 w-full max-w-[180px]">
             <Button variant="secondary" className="!w-9 !h-9 !p-0 rounded-full bg-gray-800" onClick={() => setSettings(s => ({...s, reminderInterval: Math.max(15, s.reminderInterval - 15)}))} icon={<Minus size={16} />} />
             <span className="font-mono text-xl font-bold w-12 text-center">{settings.reminderInterval}</span>
             <Button variant="secondary" className="!w-9 !h-9 !p-0 rounded-full bg-gray-800" onClick={() => setSettings(s => ({...s, reminderInterval: s.reminderInterval + 15}))} icon={<Plus size={16} />} />
          </div>
        </div>

        {/* Haptic & Sound Toggles */}
        <div className="grid grid-cols-2 gap-3">
          <div 
            onClick={() => saveSettings({ ...settings, hapticEnabled: !settings.hapticEnabled })}
            className={`flex flex-col items-center justify-center p-3 rounded-2xl border cursor-pointer transition-all active:scale-95 ${settings.hapticEnabled ? 'bg-blue-900/30 border-blue-500/50' : 'bg-gray-900/50 border-gray-800'}`}
          >
            <Smartphone size={20} className={settings.hapticEnabled ? "text-blue-400" : "text-gray-600"} />
            <span className={`text-[10px] uppercase mt-2 font-bold tracking-wider ${settings.hapticEnabled ? "text-blue-200" : "text-gray-500"}`}>Vibrate</span>
          </div>

          <div 
            onClick={() => saveSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
            className={`flex flex-col items-center justify-center p-3 rounded-2xl border cursor-pointer transition-all active:scale-95 ${settings.soundEnabled ? 'bg-blue-900/30 border-blue-500/50' : 'bg-gray-900/50 border-gray-800'}`}
          >
            {settings.soundEnabled ? <Volume2 size={20} className="text-blue-400" /> : <VolumeX size={20} className="text-gray-600" />}
            <span className={`text-[10px] uppercase mt-2 font-bold tracking-wider ${settings.soundEnabled ? "text-blue-200" : "text-gray-500"}`}>Sound</span>
          </div>
        </div>

        {/* Sound Selection */}
        {settings.soundEnabled && (
          <div className="bg-gray-900/30 rounded-2xl p-3 border border-gray-800/50">
            <div className="flex justify-between items-center mb-3 px-1">
                 <label className="text-[10px] text-gray-500 uppercase tracking-wider">Alert Tone</label>
            </div>
            <div className="flex space-x-2">
              <Button 
                variant={settings.soundType === 'drop' ? 'primary' : 'secondary'} 
                onClick={() => previewSound('drop')}
                className={`flex-1 text-[10px] h-9 !min-w-0 uppercase font-bold tracking-wide rounded-xl ${settings.soundType === 'drop' ? 'bg-blue-600' : 'bg-gray-800'}`}
              >
                Drop
              </Button>
              <Button 
                variant={settings.soundType === 'chime' ? 'primary' : 'secondary'} 
                onClick={() => previewSound('chime')}
                className={`flex-1 text-[10px] h-9 !min-w-0 uppercase font-bold tracking-wide rounded-xl ${settings.soundType === 'chime' ? 'bg-blue-600' : 'bg-gray-800'}`}
              >
                Chime
              </Button>
            </div>
          </div>
        )}

        {/* Health Connect */}
        <div 
          onClick={toggleHealthConnect}
          className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all active:scale-95 ${settings.healthConnectEnabled ? 'bg-green-900/20 border-green-500/40' : 'bg-gray-900/50 border-gray-800'}`}
        >
          <div className="flex items-center space-x-3">
            <Activity size={18} className={settings.healthConnectEnabled ? "text-green-400" : "text-gray-600"} />
            <span className={`text-xs font-bold tracking-wide ${settings.healthConnectEnabled ? "text-green-100" : "text-gray-400"}`}>Health Connect</span>
          </div>
          <div className={`w-2.5 h-2.5 rounded-full transition-colors ${settings.healthConnectEnabled ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-gray-700'}`} />
        </div>

        {/* Time Window */}
        <div className="text-center pt-2">
          <label className="text-[10px] text-gray-500 uppercase tracking-wider">Active Hours</label>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <input 
              type="time" 
              value={settings.startTime} 
              onChange={(e) => setSettings(s => ({...s, startTime: e.target.value}))}
              className="bg-gray-900 text-white rounded-xl p-3 text-center text-xs font-mono outline-none focus:ring-1 focus:ring-blue-500 w-full border border-gray-800"
            />
            <input 
              type="time" 
              value={settings.endTime} 
              onChange={(e) => setSettings(s => ({...s, endTime: e.target.value}))}
              className="bg-gray-900 text-white rounded-xl p-3 text-center text-xs font-mono outline-none focus:ring-1 focus:ring-blue-500 w-full border border-gray-800"
            />
          </div>
        </div>

      </div>
    </div>
  );

  return (
    <WearLayout>
      {view === ViewState.HOME && renderHome()}
      {view === ViewState.SIP_ENTRY && renderSipEntry()}
      {view === ViewState.REMINDER && renderReminder()}
      {view === ViewState.SETTINGS && renderSettings()}
    </WearLayout>
  );
};

export default App;