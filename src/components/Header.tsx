import React, { useState, useEffect, useRef } from 'react';
import {
  Dumbbell,
  Home,
  Calendar,
  BarChart3,
  History,
  Play,
  RotateCcw,
  Timer,
  Download,
  Upload,
  Volume2,
  VolumeX,
  X,
  Waves,
} from 'lucide-react';
import { PlanEnvironment } from '../types';
import { exportBackupJSON, importBackupJSON, resetPlanToDefault, getActiveSession } from '../utils/storage';

export type TabType = 'active' | 'swim' | 'plan' | 'analytics' | 'history';

interface HeaderProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  activeEnv: PlanEnvironment;
  onSwitchEnv: (env: PlanEnvironment) => void;
  hasActiveSession: boolean;
  onRefreshData: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  activeEnv,
  onSwitchEnv,
  hasActiveSession,
  onRefreshData,
}) => {
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showTimerMenu, setShowTimerMenu] = useState(false);
  const [backupText, setBackupText] = useState('');
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [timerActive, setTimerActive] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [liveSessionSeconds, setLiveSessionSeconds] = useState<number | null>(null);
  const timerMenuRef = useRef<HTMLDivElement>(null);

  const isHome = activeEnv === 'home';

  // Close rest timer dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (timerMenuRef.current && !timerMenuRef.current.contains(e.target as Node)) {
        setShowTimerMenu(false);
      }
    };
    if (showTimerMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showTimerMenu]);

  // Sync continuous active workout session timer from wall clock
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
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
      if (interval) clearInterval(interval);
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
    let interval: ReturnType<typeof setInterval> | null = null;
    if (timerActive && timerSeconds !== null && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
      }, 1000);
    } else if (timerSeconds === 0 && timerActive) {
      setTimerActive(false);
      if (soundEnabled) {
        try {
          const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, ctx.currentTime);
          gain.gain.setValueAtTime(0.25, ctx.currentTime);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.7);
        } catch {
          // Audio fallback
        }
      }
    }
    return () => {
      if (interval) clearInterval(interval);
    };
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
    const label = isHome ? 'Gymproluxe All-In-One Home' : 'Gym';
    if (
      confirm(
        `Are you sure you want to reset your ${label} plan back to the default preset? Your other plan and workout history will not be affected.`
      )
    ) {
      resetPlanToDefault(activeEnv);
      onRefreshData();
    }
  };

  const isSwimTab = activeTab === 'swim';

  const navItems: { id: TabType; domId: string; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    { id: 'active', domId: 'tab-active-session', label: 'Workout', shortLabel: 'Work', icon: <Play className="w-3.5 h-3.5" /> },
    { id: 'swim', domId: 'tab-swim', label: 'Swim', shortLabel: 'Swim', icon: <Waves className="w-3.5 h-3.5" /> },
    { id: 'plan', domId: 'tab-plan-manager', label: 'Plans', shortLabel: 'Plans', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'analytics', domId: 'tab-analytics', label: 'Analytics', shortLabel: 'Stats', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'history', domId: 'tab-history', label: 'History', shortLabel: 'Log', icon: <History className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="bg-white/85 backdrop-blur-md border-b border-slate-900/[0.08] text-[#111318] sticky top-0 z-40 pt-[env(safe-area-inset-top)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Left: Brand Lockup & Environment Switcher */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex items-center gap-2.5 shrink-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-xs transition-colors ${
                  isSwimTab ? 'bg-sky-700' : isHome ? 'bg-teal-700' : 'bg-[#111318]'
                }`}
              >
                {isSwimTab ? <Waves className="w-4 h-4" /> : isHome ? <Home className="w-4 h-4" /> : <Dumbbell className="w-4 h-4" />}
              </div>
              <div className="hidden md:flex items-baseline gap-1.5">
                <span className="font-extrabold text-[15px] tracking-tight text-[#111318]">
                  IronLog
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  Pro
                </span>
              </div>
            </div>

            <div className="h-5 w-px bg-slate-900/[0.09] hidden md:block" />

            {/* Tactile Segmented Gym / Home Switcher */}
            <div
              id="plan-environment-switcher"
              className="flex items-center bg-[#f1f1ed] p-0.5 rounded-lg border border-slate-900/[0.06] shrink-0"
              role="group"
              aria-label="Switch between Gym and Home plans"
            >
              <button
                id="switch-env-gym-btn"
                onClick={() => onSwitchEnv('gym')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeEnv === 'gym'
                    ? 'bg-white text-[#111318] shadow-xs border border-slate-900/[0.06]'
                    : 'text-slate-500 hover:text-slate-800 border border-transparent'
                }`}
                title="Switch to Commercial Gym Plan"
              >
                <Dumbbell className="w-3.5 h-3.5" />
                <span>Gym</span>
              </button>
              <button
                id="switch-env-home-btn"
                onClick={() => onSwitchEnv('home')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeEnv === 'home'
                    ? 'bg-white text-teal-800 shadow-xs border border-teal-900/[0.1]'
                    : 'text-slate-500 hover:text-slate-800 border border-transparent'
                }`}
                title="Switch to Gymproluxe All-In-One Home Plan"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Home</span>
              </button>
            </div>
          </div>

          {/* Center / Right: Navigation + Utilities */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live Session Pill */}
            {liveSessionSeconds !== null && (
              <button
                id="header-live-session-pill"
                onClick={() => setActiveTab('active')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 hover:bg-emerald-100 transition-colors text-xs font-mono font-semibold tabular-nums"
                title="Active workout session running — click to resume"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>{formatHeaderDuration(liveSessionSeconds)}</span>
              </button>
            )}

            {/* Primary Navigation */}
            <nav className="flex items-center gap-0.5 sm:gap-1" aria-label="Primary navigation">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={item.domId}
                    onClick={() => setActiveTab(item.id)}
                    className={`relative px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-[#111318] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-900/[0.05] hover:text-[#111318]'
                    }`}
                  >
                    {item.icon}
                    <span className="hidden sm:inline">{item.label}</span>
                    <span className="sm:hidden">{item.shortLabel}</span>
                    {item.id === 'active' && hasActiveSession && !isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 absolute top-1.5 right-1.5" />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="h-5 w-px bg-slate-900/[0.09] hidden sm:block" />

            {/* Compact Rest Timer Control */}
            <div className="relative" ref={timerMenuRef}>
              <button
                id="rest-timer-toggle-btn"
                onClick={() => setShowTimerMenu((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 border ${
                  timerActive && timerSeconds !== null
                    ? 'bg-amber-50 text-amber-900 border-amber-200 font-mono tabular-nums'
                    : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-900/[0.1]'
                }`}
                title="Rest timer"
              >
                <Timer className="w-3.5 h-3.5" />
                {timerSeconds !== null ? (
                  <span className="font-mono tabular-nums">
                    {Math.floor(timerSeconds / 60)}:{(timerSeconds % 60).toString().padStart(2, '0')}
                  </span>
                ) : (
                  <span className="hidden lg:inline">Rest</span>
                )}
              </button>

              {showTimerMenu && (
                <div className="absolute right-0 mt-2 w-60 surface-modal rounded-xl p-3.5 z-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Rest Timer
                    </span>
                    <button
                      onClick={() => setSoundEnabled(!soundEnabled)}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition-colors"
                      title={soundEnabled ? 'Mute alert sound' : 'Enable alert sound'}
                    >
                      {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {[60, 90, 120].map((secs) => (
                      <button
                        key={secs}
                        id={`rest-timer-${secs}s-btn`}
                        onClick={() => startRestTimer(secs)}
                        className={`py-2 rounded-lg text-xs font-mono font-semibold transition-all border ${
                          timerSeconds === secs && timerActive
                            ? 'bg-[#111318] text-white border-[#111318]'
                            : 'bg-[#f6f6f3] hover:bg-slate-200/70 text-slate-800 border-slate-900/[0.06]'
                        }`}
                      >
                        {secs}s
                      </button>
                    ))}
                  </div>

                  {timerSeconds !== null && (
                    <div className="pt-2.5 border-t border-slate-900/[0.07] flex items-center justify-between">
                      <span className="font-mono text-lg font-bold text-[#111318] tabular-nums">
                        {Math.floor(timerSeconds / 60)}:{(timerSeconds % 60).toString().padStart(2, '0')}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setTimerActive(!timerActive)}
                          className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#111318] text-white hover:bg-slate-800 transition-colors"
                        >
                          {timerActive ? 'Pause' : 'Resume'}
                        </button>
                        <button
                          onClick={() => {
                            setTimerActive(false);
                            setTimerSeconds(null);
                          }}
                          className="px-2 py-1 rounded-md text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Backup & Settings Trigger */}
            <button
              id="open-backup-modal-btn"
              onClick={handleExport}
              className="p-2 text-slate-500 hover:text-[#111318] hover:bg-slate-900/[0.05] rounded-lg transition-colors"
              title="Backup, Restore & Reset"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Backup / Restore Modal */}
      {showBackupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-sm p-4">
          <div className="surface-modal rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#111318] tracking-tight">
                  Backup, Restore &amp; Preset Tools
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Export your Gym &amp; Home (Gymproluxe) plans along with full workout and swimming history, or paste a backup JSON to restore.
                </p>
              </div>
              <button
                onClick={() => setShowBackupModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              value={backupText}
              onChange={(e) => setBackupText(e.target.value)}
              rows={8}
              className="w-full input-pro bg-[#f6f6f3] p-3 text-xs font-mono text-slate-800"
              placeholder="Paste JSON backup string here..."
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-900/[0.07]">
              <button
                onClick={handleReset}
                className="px-3 py-2 bg-red-50 hover:bg-red-100/80 text-red-700 text-xs font-semibold rounded-lg border border-red-200/80 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset {isHome ? 'Home' : 'Gym'} Plan
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleImport}
                  className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg border border-slate-900/[0.12] transition-colors flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" /> Import JSON
                </button>
                <button
                  onClick={() => setShowBackupModal(false)}
                  className="px-4 py-2 bg-[#111318] hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors"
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
