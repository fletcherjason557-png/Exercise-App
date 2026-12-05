import React, { useState, useEffect } from 'react';
import { Dumbbell, Calendar, BarChart3, History, Play, CheckCircle2, RotateCcw, Timer, Download, Upload, Volume2, VolumeX, Radio } from 'lucide-react';
import { exportBackupJSON, importBackupJSON, resetPlanToDefault, getActiveSession } from '../utils/storage';

export type TabType = 'active' | 'plan' | 'analytics' | 'history';

interface HeaderProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  hasActiveSession: boolean;
  onRefreshData: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  hasActiveSession,
  onRefreshData,
}) => {
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [backupText, setBackupText] = useState('');
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [timerActive, setTimerActive] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [liveSessionSeconds, setLiveSessionSeconds] = useState<number | null>(null);

  // Sync continuous active workout session timer from wall clock
  useEffect(() => {
    let interval: any = null;
    const syncActiveWorkoutTime = () => {
      const active = getActiveSession();
      if (active && !active.isFinished && active.startTime) {
        const startMs = new Date(active.startTime).getTime();
        const diffSecs = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
        setLiveSessionSeconds(diffSecs);
      } else {
        setLiveSessionSeconds(null);
      }
    };

    syncActiveWorkoutTime();
    interval = setInterval(syncActiveWorkoutTime, 1000);

    const handleVisibility = () => {
      if (!document.hidden) syncActiveWorkoutTime();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', syncActiveWorkoutTime);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', syncActiveWorkoutTime);
    };
  }, [hasActiveSession]);

  const formatHeaderDuration = (secs: number) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Rest Timer logic
  useEffect(() => {
    let interval: any = null;
    if (timerActive && timerSeconds !== null && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
      }, 1000);
    } else if (timerSeconds === 0 && timerActive) {
      setTimerActive(false);
      if (soundEnabled) {
        try {
          const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
          gain.gain.setValueAtTime(0.3, ctx.currentTime);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.8);
        } catch (e) {
          console.log('Audio alert fallback');
        }
      }
    }
    return () => clearInterval(interval);
  }, [timerActive, timerSeconds, soundEnabled]);

  const startRestTimer = (secs: number) => {
    setTimerSeconds(secs);
    setTimerActive(true);
  };

  const handleExport = () => {
    const json = exportBackupJSON();
    setBackupText(json);
    setShowBackupModal(true);
  };

  const handleImport = () => {
    if (!backupText.trim()) return;
    const ok = importBackupJSON(backupText);
    if (ok) {
      alert('Data imported successfully!');
      setShowBackupModal(false);
      onRefreshData();
    } else {
      alert('Invalid backup JSON format.');
    }
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset your workout plan back to default preset? This will not erase your workout history.')) {
      resetPlanToDefault();
      onRefreshData();
    }
  };

  return (
    <header className="bg-white border-b border-slate-200 text-slate-900 sticky top-0 z-40 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo & App Title */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center text-white font-bold shadow-sm">
              <Dumbbell className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-base text-slate-900 tracking-tight">
                  IronLog Pro <span className="text-slate-400 font-normal">/</span> <span className="text-indigo-600 font-medium">Hypertrophy Plan</span>
                </h1>
                <span className="hidden sm:inline-block text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Pro Log
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden md:block">High density workout tracker & video guides</p>
            </div>
          </div>

          {/* Quick Rest Timer Bar */}
          <div className="hidden lg:flex items-center gap-2 bg-slate-50 p-1 rounded-lg border border-slate-200">
            <Timer className="w-3.5 h-3.5 text-indigo-600 ml-1" />
            <span className="text-xs font-semibold text-slate-600 mr-1">Rest:</span>
            {[60, 90, 120].map((secs) => (
              <button
                key={secs}
                id={`rest-timer-${secs}s-btn`}
                onClick={() => startRestTimer(secs)}
                className={`text-xs px-2.5 py-1 rounded font-semibold transition-colors ${
                  timerSeconds === secs && timerActive
                    ? 'bg-indigo-600 text-white font-bold shadow-sm'
                    : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                }`}
              >
                {secs}s
              </button>
            ))}
            {timerSeconds !== null && (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200 text-xs font-mono font-bold text-indigo-600">
                <span>
                  {Math.floor(timerSeconds / 60)}:{(timerSeconds % 60).toString().padStart(2, '0')}
                </span>
                <button
                  onClick={() => setTimerActive(!timerActive)}
                  className="text-[10px] uppercase font-sans text-slate-500 hover:text-slate-900 font-bold"
                >
                  {timerActive ? 'Pause' : 'Resume'}
                </button>
              </div>
            )}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-1 text-slate-400 hover:text-slate-700 rounded"
              title={soundEnabled ? 'Mute alert sound' : 'Enable alert sound'}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Continuous Active Workout Live Pill */}
          {liveSessionSeconds !== null && (
            <button
              id="header-live-session-pill"
              onClick={() => setActiveTab('active')}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 transition-colors text-xs font-mono font-bold shadow-xs cursor-pointer"
              title="Continuous background workout session active - click to view"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-sans text-[10px] uppercase font-bold text-emerald-700 hidden sm:inline">Active:</span>
              <span>{formatHeaderDuration(liveSessionSeconds)}</span>
            </button>
          )}

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 sm:gap-1.5">
            <button
              id="tab-active-session"
              onClick={() => setActiveTab('active')}
              className={`relative px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'active'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Workout</span>
              {hasActiveSession && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping absolute top-1 right-1" />
              )}
            </button>

            <button
              id="tab-plan-manager"
              onClick={() => setActiveTab('plan')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'plan'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Plan Manager</span>
              <span className="sm:hidden">Plan</span>
            </button>

            <button
              id="tab-analytics"
              onClick={() => setActiveTab('analytics')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'analytics'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Analytics</span>
              <span className="sm:hidden">Stats</span>
            </button>

            <button
              id="tab-history"
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'history'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden md:inline">History Log</span>
              <span className="md:hidden">Log</span>
            </button>

            {/* Settings/Backup Toggle */}
            <div className="border-l border-slate-200 pl-1.5 ml-1">
              <button
                id="open-backup-modal-btn"
                onClick={handleExport}
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors"
                title="Backup / Restore / Reset"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </nav>
        </div>
      </div>

      {/* Backup / Restore Modal */}
      {showBackupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Download className="w-5 h-5 text-indigo-600" /> Backup, Import & Preset Tools
            </h3>
            <p className="text-xs text-slate-500">
              Copy your full workout plan and history JSON below to export, or paste a saved backup string to restore your data.
            </p>

            <textarea
              value={backupText}
              onChange={(e) => setBackupText(e.target.value)}
              rows={8}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-mono text-slate-800 focus:outline-none focus:border-indigo-600"
              placeholder="Paste JSON backup string here..."
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <button
                onClick={handleReset}
                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold rounded border border-red-200 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Plan to Preset
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleImport}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded border border-slate-200 transition-colors flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" /> Import JSON
                </button>
                <button
                  onClick={() => setShowBackupModal(false)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
