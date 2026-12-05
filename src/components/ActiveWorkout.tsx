import React, { useState, useEffect, useCallback } from 'react';
import {
  Play,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Youtube,
  Plus,
  Trash2,
  Check,
  Clock,
  Flame,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Home,
  ArrowRight,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  WorkoutPlan,
  WorkoutSession,
  ExerciseSessionLog,
  CompletionStatus,
  Exercise,
  ExerciseSuggestion,
  PlanEnvironment,
  isNoWeightExercise,
  isTimedCardioExercise,
} from '../types';
import { GYMPROLUXE_RESISTANCE_GUIDE } from '../data/defaultPlans';
import {
  getActiveSession,
  saveActiveSession,
  saveWorkoutSession,
  getWorkoutSessions,
  getProgressionSuggestions,
  saveProgressionSuggestions,
} from '../utils/storage';
import { generateProgressionSuggestions } from '../utils/progressionEngine';
import { ProgressionModal } from './ProgressionModal';

interface ActiveWorkoutProps {
  plan: WorkoutPlan;
  allPlans: Record<PlanEnvironment, WorkoutPlan>;
  activeEnv: PlanEnvironment;
  onSwitchEnv: (env: PlanEnvironment) => void;
  onPlanUpdated: (updatedPlan: WorkoutPlan) => void;
  onOpenVideo: (exercise: Exercise) => void;
  onWorkoutFinished: () => void;
}

export const ActiveWorkout: React.FC<ActiveWorkoutProps> = ({
  plan,
  allPlans,
  activeEnv,
  onSwitchEnv,
  onPlanUpdated,
  onOpenVideo,
  onWorkoutFinished,
}) => {
  const [selectedDayId, setSelectedDayId] = useState<string>(plan.days[0]?.id || '');
  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [expandedExerciseId, setExpandedExerciseId] = useState<string | null>(null);
  const [transferredNotice, setTransferredNotice] = useState<string | null>(null);

  const isHome = activeEnv === 'home';

  // Keep selectedDayId valid when switching between Gym and Home plans
  useEffect(() => {
    if (!activeSession) {
      const existsInPlan = plan.days.some((d) => d.id === selectedDayId);
      if (!existsInPlan && plan.days[0]) {
        setSelectedDayId(plan.days[0].id);
      }
    }
  }, [plan, activeSession, selectedDayId]);

  // Progressive exercise recommendation modal state
  const [showProgressionModal, setShowProgressionModal] = useState(false);
  const [progressionSuggestions, setProgressionSuggestions] = useState<ExerciseSuggestion[]>(() =>
    getProgressionSuggestions()
  );
  const [sessionSummaryStats, setSessionSummaryStats] = useState<{
    dayName: string;
    durationFormatted: string;
    volume: number;
    completedCount: number;
    totalCount: number;
  } | null>(null);

  // Format Elapsed Duration helper
  const formatDuration = useCallback((secs: number) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }, []);

  // Restore or sync active session on mount
  useEffect(() => {
    const saved = getActiveSession();
    if (saved) {
      setActiveSession(saved);
      setSelectedDayId(saved.dayId);
      const startMs = new Date(saved.startTime).getTime();
      const diffSecs = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
      setElapsedSeconds(diffSecs);
    }
  }, []);

  // Continuous Workout Timer
  useEffect(() => {
    if (!activeSession || activeSession.isFinished) {
      document.title = 'IronLog Pro — Gym & Home Strength Tracker';
      return;
    }

    const syncContinuousTimer = () => {
      if (activeSession.startTime) {
        const startMs = new Date(activeSession.startTime).getTime();
        const diffSecs = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
        setElapsedSeconds(diffSecs);
        document.title = `[${formatDuration(diffSecs)}] ${activeSession.dayName} • IronLog Pro`;
      }
    };

    syncContinuousTimer();
    const interval = setInterval(syncContinuousTimer, 1000);

    const handleVisibilityChange = () => {
      if (!document.hidden) syncContinuousTimer();
    };
    const handleFocus = () => syncContinuousTimer();

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('pageshow', handleFocus);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('pageshow', handleFocus);
      document.title = 'IronLog Pro — Gym & Home Strength Tracker';
    };
  }, [activeSession?.startTime, activeSession?.isFinished, activeSession?.dayName, formatDuration]);

  // Persist session state to localStorage
  useEffect(() => {
    if (activeSession && !activeSession.isFinished) {
      const startMs = new Date(activeSession.startTime).getTime();
      const trueDiff = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
      saveActiveSession({
        ...activeSession,
        durationSeconds: trueDiff,
      });
    }
  }, [activeSession, elapsedSeconds]);

  // Start a new workout session for selected day
  const handleStartWorkout = (dayIdToStart: string) => {
    const day = plan.days.find((d) => d.id === dayIdToStart);
    if (!day) return;

    const previousSessions = getWorkoutSessions();
    let transferredCount = 0;

    const initialLogs: ExerciseSessionLog[] = day.exercises.map((ex) => {
      let pastLog: ExerciseSessionLog | undefined;

      const lastSessionForDay = previousSessions.find(
        (s) =>
          (s.dayId === day.id || s.dayName.toLowerCase().trim() === day.name.toLowerCase().trim()) &&
          s.exerciseLogs &&
          s.exerciseLogs.length > 0
      );
      if (lastSessionForDay) {
        pastLog = lastSessionForDay.exerciseLogs.find(
          (l) => l.exerciseId === ex.id || l.exerciseName.toLowerCase().trim() === ex.name.toLowerCase().trim()
        );
      }

      if (!pastLog) {
        for (const s of previousSessions) {
          if (s.exerciseLogs && s.exerciseLogs.length > 0) {
            const match = s.exerciseLogs.find(
              (l) => l.exerciseId === ex.id || l.exerciseName.toLowerCase().trim() === ex.name.toLowerCase().trim()
            );
            if (match) {
              pastLog = match;
              break;
            }
          }
        }
      }

      if (pastLog && pastLog.sets && pastLog.sets.length > 0) {
        transferredCount++;
      }

      const numSets = Math.max(1, ex.targetSets || 1);
      const sets = Array.from({ length: numSets }).map((_, idx) => {
        if (pastLog && pastLog.sets && pastLog.sets.length > 0) {
          const pastSet = pastLog.sets[idx] || pastLog.sets[pastLog.sets.length - 1];
          return {
            setNumber: idx + 1,
            targetReps: pastSet.targetReps || ex.targetReps,
            targetWeight: pastSet.targetWeight !== undefined ? pastSet.targetWeight : ex.targetWeight || 0,
            actualReps:
              pastSet.actualReps !== undefined
                ? pastSet.actualReps
                : parseInt(ex.targetReps.split('-')[0], 10) || 10,
            actualWeight: pastSet.actualWeight !== undefined ? pastSet.actualWeight : ex.targetWeight || 0,
            actualMinutes: pastSet.actualMinutes !== undefined ? pastSet.actualMinutes : 0,
            actualSeconds: pastSet.actualSeconds !== undefined ? pastSet.actualSeconds : 0,
            completed: false,
          };
        }

        return {
          setNumber: idx + 1,
          targetReps: ex.targetReps,
          targetWeight: ex.targetWeight || 0,
          actualReps: parseInt(ex.targetReps.split('-')[0], 10) || 10,
          actualWeight: ex.targetWeight || 0,
          actualMinutes: 0,
          actualSeconds: 0,
          completed: false,
        };
      });

      return {
        exerciseId: ex.id,
        exerciseName: ex.name,
        category: ex.category,
        status: 'completed',
        modifiedNotes: '',
        sets,
        totalVolume: 0,
      };
    });

    const newSession: WorkoutSession = {
      id: `session-${Date.now()}`,
      planId: plan.id,
      planTitle: plan.title,
      environment: plan.environment || activeEnv,
      dayId: day.id,
      dayName: day.name,
      startTime: new Date().toISOString(),
      durationSeconds: 0,
      exerciseLogs: initialLogs,
      overallNotes: '',
      isFinished: false,
    };

    setActiveSession(newSession);
    setSelectedDayId(day.id);
    setElapsedSeconds(0);
    saveActiveSession(newSession);
    setValidationError(null);

    if (transferredCount > 0) {
      setTransferredNotice(
        `Loaded weights, reps & times from your previous session (${transferredCount} exercise${transferredCount > 1 ? 's' : ''}).`
      );
    } else {
      setTransferredNotice(null);
    }
  };

  const handleStatusChange = (exerciseId: string, status: CompletionStatus) => {
    if (!activeSession) return;
    setActiveSession({
      ...activeSession,
      exerciseLogs: activeSession.exerciseLogs.map((log) =>
        log.exerciseId === exerciseId ? { ...log, status } : log
      ),
    });
    setValidationError(null);
  };

  const handleNoteChange = (exerciseId: string, note: string) => {
    if (!activeSession) return;
    setActiveSession({
      ...activeSession,
      exerciseLogs: activeSession.exerciseLogs.map((log) =>
        log.exerciseId === exerciseId ? { ...log, modifiedNotes: note } : log
      ),
    });
    setValidationError(null);
  };

  const handleToggleSet = (exerciseId: string, setIdx: number) => {
    if (!activeSession) return;
    setActiveSession({
      ...activeSession,
      exerciseLogs: activeSession.exerciseLogs.map((log) => {
        if (log.exerciseId !== exerciseId) return log;
        const newSets = [...log.sets];
        newSets[setIdx] = { ...newSets[setIdx], completed: !newSets[setIdx].completed };
        const totalVol = newSets.reduce((sum, s) => (s.completed ? sum + s.actualWeight * s.actualReps : sum), 0);
        return { ...log, sets: newSets, totalVolume: totalVol };
      }),
    });
  };

  const handleUpdateSetVal = (
    exerciseId: string,
    setIdx: number,
    field: 'actualWeight' | 'actualReps' | 'targetWeight' | 'targetReps' | 'actualMinutes' | 'actualSeconds',
    value: string | number
  ) => {
    if (!activeSession) return;
    setActiveSession({
      ...activeSession,
      exerciseLogs: activeSession.exerciseLogs.map((log) => {
        if (log.exerciseId !== exerciseId) return log;
        const newSets = [...log.sets];
        newSets[setIdx] = {
          ...newSets[setIdx],
          [field]: field === 'targetReps' ? String(value) : typeof value === 'number' ? Math.max(0, value) : value,
        };
        const totalVol = newSets.reduce(
          (sum, s) => (s.completed ? sum + (s.actualWeight || 0) * (s.actualReps || 0) : sum),
          0
        );
        return { ...log, sets: newSets, totalVolume: totalVol };
      }),
    });
  };

  const handleAddSet = (exerciseId: string) => {
    if (!activeSession) return;
    setActiveSession({
      ...activeSession,
      exerciseLogs: activeSession.exerciseLogs.map((log) => {
        if (log.exerciseId !== exerciseId) return log;
        const lastSet = log.sets[log.sets.length - 1];
        return {
          ...log,
          sets: [
            ...log.sets,
            {
              setNumber: log.sets.length + 1,
              targetReps: lastSet?.targetReps || '10',
              targetWeight: lastSet?.targetWeight || 0,
              actualReps: lastSet?.actualReps || 10,
              actualWeight: lastSet?.actualWeight || 0,
              actualMinutes: lastSet?.actualMinutes || 0,
              actualSeconds: lastSet?.actualSeconds || 0,
              completed: false,
            },
          ],
        };
      }),
    });
  };

  const handleRemoveSet = (exerciseId: string, setIdx: number) => {
    if (!activeSession) return;
    setActiveSession({
      ...activeSession,
      exerciseLogs: activeSession.exerciseLogs.map((log) => {
        if (log.exerciseId !== exerciseId || log.sets.length <= 1) return log;
        const newSets = log.sets
          .filter((_, idx) => idx !== setIdx)
          .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
        const totalVol = newSets.reduce((sum, s) => (s.completed ? sum + s.actualWeight * s.actualReps : sum), 0);
        return { ...log, sets: newSets, totalVolume: totalVol };
      }),
    });
  };

  // Validate & Finish Workout
  const handleFinishWorkout = () => {
    if (!activeSession) return;

    const invalidExercise = activeSession.exerciseLogs.find((log) => {
      if (log.status !== 'completed') {
        return !log.modifiedNotes || log.modifiedNotes.trim().length === 0;
      }
      return false;
    });

    if (invalidExercise) {
      setValidationError(
        `Please add a brief note for "${invalidExercise.exerciseName}" explaining what you modified or why it was skipped.`
      );
      setExpandedExerciseId(invalidExercise.exerciseId);
      return;
    }

    const trueDuration = Math.max(1, Math.floor((Date.now() - new Date(activeSession.startTime).getTime()) / 1000));
    const finishedSession: WorkoutSession = {
      ...activeSession,
      endTime: new Date().toISOString(),
      durationSeconds: trueDuration,
      isFinished: true,
    };

    saveWorkoutSession(finishedSession);
    saveActiveSession(null);

    const sessionPlan = allPlans[finishedSession.environment || activeEnv] || plan;
    const progressiveSuggestions = generateProgressionSuggestions(finishedSession, sessionPlan);
    saveProgressionSuggestions(progressiveSuggestions);
    setProgressionSuggestions(progressiveSuggestions);

    setSessionSummaryStats({
      dayName: activeSession.dayName,
      durationFormatted: formatDuration(trueDuration),
      volume: totalVolumeCalculated,
      completedCount: activeSession.exerciseLogs.filter((l) => l.status === 'completed').length,
      totalCount: activeSession.exerciseLogs.length,
    });
    setShowProgressionModal(true);

    setActiveSession(null);
    setElapsedSeconds(0);
    document.title = 'IronLog Pro — Gym & Home Strength Tracker';

    try {
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {
      // Confetti fallback
    }
  };

  const handleCancelWorkout = () => {
    if (confirm('Cancel current workout session? Logged data for this session will be discarded.')) {
      saveActiveSession(null);
      setActiveSession(null);
      setElapsedSeconds(0);
      setValidationError(null);
      document.title = 'IronLog Pro — Gym & Home Strength Tracker';
    }
  };

  const handleOpenManualProgressions = (dayToUse?: string) => {
    const dayObj = plan.days.find((d) => d.id === (dayToUse || selectedDayId)) || plan.days[0];
    const pseudoSession: WorkoutSession = {
      id: `session-preview-${Date.now()}`,
      planId: plan.id,
      planTitle: plan.title,
      environment: plan.environment || activeEnv,
      dayId: dayObj.id,
      dayName: dayObj.name,
      startTime: new Date().toISOString(),
      durationSeconds: 3600,
      exerciseLogs: dayObj.exercises.map((e) => ({
        exerciseId: e.id,
        exerciseName: e.name,
        category: e.category,
        status: 'completed',
        sets: [],
        totalVolume: 1200,
      })),
      isFinished: true,
    };
    const generated = generateProgressionSuggestions(pseudoSession, plan);
    saveProgressionSuggestions(generated);
    setProgressionSuggestions(generated);
    setSessionSummaryStats(null);
    setShowProgressionModal(true);
  };

  const activeSessionEnv: PlanEnvironment = activeSession?.environment || activeEnv;
  const activeSessionPlan = activeSession ? allPlans[activeSessionEnv] || plan : plan;
  const isSessionHome = activeSessionEnv === 'home';
  const currentDay =
    activeSessionPlan.days.find((d) => d.id === (activeSession ? activeSession.dayId : selectedDayId)) ||
    activeSessionPlan.days[0];

  const totalVolumeCalculated = activeSession
    ? activeSession.exerciseLogs.reduce((acc, log) => acc + log.totalVolume, 0)
    : 0;

  const totalLoggedSets = activeSession
    ? activeSession.exerciseLogs.reduce((acc, log) => acc + (log.status === 'skipped' ? 0 : log.sets.length), 0)
    : 0;

  const completedLoggedSets = activeSession
    ? activeSession.exerciseLogs.reduce(
        (acc, log) => acc + (log.status === 'skipped' ? 0 : log.sets.filter((s) => s.completed).length),
        0
      )
    : 0;

  const progressPercent = totalLoggedSets > 0 ? Math.round((completedLoggedSets / totalLoggedSets) * 100) : 0;

  const envSuggestions = progressionSuggestions.filter((s) => (s.planEnvironment || 'gym') === activeEnv);
  const pendingSuggestionsCount = envSuggestions.filter((s) => s.status === 'pending').length;

  return (
    <div className="space-y-6 pb-12 text-[#111318]">
      {!activeSession ? (
        <div className="space-y-6">
          {/* Editorial Header Section */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.12em]">
                <span className={isHome ? 'text-teal-700' : 'text-blue-700'}>
                  {isHome ? 'Gymproluxe All-In-One · Home' : 'Commercial Gym Routine'}
                </span>
                <span className="text-slate-300">&bull;</span>
                <button
                  onClick={() => onSwitchEnv(isHome ? 'gym' : 'home')}
                  className="text-slate-500 hover:text-[#111318] transition-colors font-semibold normal-case tracking-normal"
                >
                  Switch to {isHome ? 'Gym' : 'Home'} plan
                </button>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111318]">
                {isHome ? 'Home Band Training' : 'Strength & Conditioning'}
              </h1>
              <p className="text-sm text-slate-500 max-w-xl leading-relaxed">
                {isHome
                  ? 'Select a Gymproluxe routine below to log resistance mass in kg, view attachment setups, and open official form videos.'
                  : 'Choose your training day below to start a timed session with automatic weight carryover and embedded video guides.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
              <button
                id="view-progressions-btn"
                onClick={() => handleOpenManualProgressions(selectedDayId)}
                className="px-4 py-2.5 bg-white hover:bg-slate-50 text-[#111318] font-semibold text-xs rounded-xl border border-slate-900/[0.12] shadow-xs transition-all flex items-center gap-2"
                title="Review progressive strength & stamina upgrades"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isHome ? 'text-teal-700' : 'text-blue-700'}`} />
                <span>Progressions</span>
                {pendingSuggestionsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#111318] text-white text-[10px] font-mono font-bold leading-none">
                    {pendingSuggestionsCount}
                  </span>
                )}
              </button>

              <button
                id="start-selected-workout-btn"
                onClick={() => handleStartWorkout(selectedDayId)}
                className={`px-5 py-2.5 text-white font-semibold text-xs rounded-xl shadow-sm transition-all flex items-center gap-2 ${
                  isHome
                    ? 'bg-teal-700 hover:bg-teal-800'
                    : 'bg-[#111318] hover:bg-slate-800'
                }`}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start {currentDay?.name || 'Session'}</span>
              </button>
            </div>
          </div>

          {/* Gymproluxe Resistance Mass Reference Strip */}
          {isHome && (
            <div className="px-4 py-3 bg-teal-950/[0.035] border border-teal-900/[0.1] rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-teal-950">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-teal-800 bg-white px-2 py-0.5 rounded-md border border-teal-900/[0.1]">
                  Mass Key
                </span>
                <span className="font-medium text-teal-900">{GYMPROLUXE_RESISTANCE_GUIDE.summary}</span>
              </div>
              <span className="text-[11px] text-teal-700 font-medium">Log total band mass in kg</span>
            </div>
          )}

          {/* Day Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {plan.days.map((day, idx) => {
              const isSelected = day.id === selectedDayId;
              const totalSets = day.exercises.reduce((sum, ex) => sum + (ex.targetSets || 0), 0);
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => setSelectedDayId(day.id)}
                  className={`text-left p-5 rounded-2xl relative overflow-hidden transition-all ${
                    isSelected
                      ? 'surface-card ring-1 ring-[#111318]/15 shadow-md'
                      : 'surface-card-interactive opacity-85 hover:opacity-100'
                  }`}
                >
                  {/* Subtle top indicator bar */}
                  <div
                    className={`absolute top-0 inset-x-0 h-[3px] transition-opacity ${
                      isSelected
                        ? isHome
                          ? 'bg-teal-700 opacity-100'
                          : 'bg-[#111318] opacity-100'
                        : 'opacity-0'
                    }`}
                  />

                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-[11px] font-semibold text-slate-400">
                      0{idx + 1}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                      {day.exercises.length} exercises &middot; {totalSets} sets
                    </span>
                  </div>

                  <h2 className="font-bold text-[15px] text-[#111318] tracking-tight">{day.name}</h2>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {day.description || 'Custom training routine.'}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Exercise Lineup Table Card */}
          {currentDay && (
            <div className="surface-card rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-900/[0.06] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#111318] tracking-tight">
                    {currentDay.name} — Exercise Lineup
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {currentDay.exercises.length} scheduled movements
                  </p>
                </div>

                {envSuggestions.length > 0 && (
                  <button
                    onClick={() => {
                      setSessionSummaryStats(null);
                      setShowProgressionModal(true);
                    }}
                    className="text-xs font-semibold text-slate-700 hover:text-[#111318] flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f6f6f3] hover:bg-slate-200/70 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>{pendingSuggestionsCount} progression suggestions</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-900/[0.06]">
                {currentDay.exercises.map((ex, i) => (
                  <div
                    key={ex.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#fafaf8] transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span className="font-mono text-xs font-semibold text-slate-400 pt-0.5 w-5 shrink-0 tabular-nums">
                        {(i + 1).toString().padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-[#111318]">{ex.name}</span>
                          <span className="text-[11px] font-medium text-slate-500 bg-[#f1f1ed] px-2 py-0.5 rounded-md">
                            {ex.category}
                          </span>
                          {ex.equipmentSetup && (
                            <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-900/[0.08]">
                              {ex.equipmentSetup}
                            </span>
                          )}
                        </div>
                        {ex.notes && (
                          <p className="text-xs text-slate-500 mt-1 line-clamp-1">{ex.notes}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 pl-8 sm:pl-0 shrink-0">
                      <div className="font-mono text-xs font-semibold text-slate-700 tabular-nums text-right">
                        <span>{ex.targetSets} × {ex.targetReps}</span>
                        {ex.targetWeight && !isNoWeightExercise(ex.name) ? (
                          <span className="text-slate-400 font-medium">
                            {' '}@ <strong className="text-[#111318]">{ex.targetWeight} {ex.weightUnit}</strong>
                          </span>
                        ) : null}
                      </div>

                      <button
                        onClick={() => onOpenVideo(ex)}
                        className="px-2.5 py-1.5 text-slate-600 hover:text-red-600 bg-white hover:bg-red-50 rounded-lg border border-slate-900/[0.1] hover:border-red-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        title="Watch YouTube Form Video"
                      >
                        <Youtube className="w-3.5 h-3.5 text-red-600" />
                        <span>Form</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ACTIVE WORKOUT TRACKER VIEW */
        <div className="space-y-5">
          {/* Sticky Live Session Telemetry Bar */}
          <div className="surface-card rounded-2xl p-4 sm:p-5 sticky top-[72px] z-30 bg-white/95 backdrop-blur-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Live Session
                  </span>
                  <span className="text-slate-300">&bull;</span>
                  <span className={isSessionHome ? 'text-teal-700' : 'text-slate-500'}>
                    {isSessionHome ? 'Home · Gymproluxe' : 'Commercial Gym'}
                  </span>
                </div>
                <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#111318]">
                  {activeSession.dayName}
                </h1>
              </div>

              {/* Telemetry Metrics & Finish Controls */}
              <div className="flex flex-wrap items-center gap-3 sm:gap-5">
                <div className="flex items-center gap-4">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Elapsed
                    </div>
                    <div className="text-base font-mono font-bold text-[#111318] tabular-nums">
                      {formatDuration(elapsedSeconds)}
                    </div>
                  </div>

                  <div className="h-7 w-px bg-slate-900/[0.08]" />

                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Flame className="w-3 h-3 text-amber-500" /> Volume
                    </div>
                    <div className="text-base font-mono font-bold text-[#111318] tabular-nums">
                      {totalVolumeCalculated.toLocaleString()} <span className="text-xs font-medium text-slate-400">kg</span>
                    </div>
                  </div>

                  <div className="h-7 w-px bg-slate-900/[0.08] hidden sm:block" />

                  <div className="hidden sm:block">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Sets</div>
                    <div className="text-base font-mono font-bold text-[#111318] tabular-nums">
                      {completedLoggedSets}
                      <span className="text-xs font-medium text-slate-400">/{totalLoggedSets}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 ml-auto sm:ml-0">
                  <button
                    id="finish-workout-btn"
                    onClick={handleFinishWorkout}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Finish Session
                  </button>
                  <button
                    onClick={handleCancelWorkout}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                    title="Cancel Workout"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Thin Session Progress Bar */}
            <div className="mt-3.5 h-1.5 w-full bg-[#f1f1ed] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isSessionHome ? 'bg-teal-600' : 'bg-[#111318]'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Compact Mass Guide during Home Session */}
            {isSessionHome && (
              <div className="mt-3 px-3 py-2 bg-teal-950/[0.035] border border-teal-900/[0.08] rounded-lg text-xs text-teal-900">
                <strong className="font-semibold">Gymproluxe Mass Key:</strong> {GYMPROLUXE_RESISTANCE_GUIDE.summary}
              </div>
            )}

            {/* Validation Error Box */}
            {validationError && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs font-medium flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Completion Note Required</div>
                  <p className="mt-0.5 text-red-700">{validationError}</p>
                </div>
              </div>
            )}

            {/* Previous Session Data Transferred Notice */}
            {transferredNotice && !validationError && (
              <div className="mt-3 px-3.5 py-2.5 bg-[#f6f6f3] border border-slate-900/[0.07] rounded-xl text-slate-700 text-xs font-medium flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  <span>{transferredNotice}</span>
                </div>
                <button
                  onClick={() => setTransferredNotice(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
                  title="Dismiss"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Exercise Logs List */}
          <div className="space-y-4">
            {activeSession.exerciseLogs.map((log, exIndex) => {
              const exDef =
                currentDay?.exercises.find((e) => e.id === log.exerciseId) ||
                [...allPlans.gym.days, ...allPlans.home.days]
                  .flatMap((d) => d.exercises)
                  .find((e) => e.id === log.exerciseId || e.name.toLowerCase() === log.exerciseName.toLowerCase()) || {
                  id: log.exerciseId,
                  name: log.exerciseName,
                  category: log.category,
                  targetSets: log.sets.length,
                  targetReps: '10',
                  targetWeight: log.sets[0]?.targetWeight || 0,
                  weightUnit: 'kg' as const,
                  youtubeUrl: '',
                  youtubeVideoId: '',
                };

              const isExpanded = expandedExerciseId === log.exerciseId || expandedExerciseId === null;
              const hideWeight = isNoWeightExercise(log.exerciseName);
              const isTimed = isTimedCardioExercise(log.exerciseName);
              const doneSets = log.sets.filter((s) => s.completed).length;

              return (
                <div
                  key={log.exerciseId}
                  className={`surface-card rounded-2xl overflow-hidden transition-all ${
                    log.status === 'skipped' ? 'opacity-75' : ''
                  }`}
                >
                  {/* Unified Exercise Card Header */}
                  <div className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-900/[0.06]">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span className="font-mono text-xs font-bold text-slate-400 pt-0.5 w-5 shrink-0 tabular-nums">
                        {(exIndex + 1).toString().padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-[15px] font-bold text-[#111318] tracking-tight">{log.exerciseName}</h3>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#f1f1ed] text-slate-600">
                            {log.category}
                          </span>
                          {exDef.equipmentSetup && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-900/[0.08]">
                              {exDef.equipmentSetup}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                          Target {log.sets.length} × {exDef.targetReps}
                          {exDef.targetWeight && !hideWeight ? ` @ ${exDef.targetWeight} ${exDef.weightUnit}` : ''}
                          {log.status !== 'skipped' && (
                            <span className="font-sans text-slate-400">
                              {' '}&middot; {doneSets}/{log.sets.length} done
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Right: Inline Status Control + Form Video + Collapse */}
                    <div className="flex flex-wrap items-center gap-2 pl-8 lg:pl-0">
                      <div className="flex items-center bg-[#f1f1ed] p-0.5 rounded-lg border border-slate-900/[0.05]">
                        <button
                          id={`status-completed-${log.exerciseId}`}
                          onClick={() => handleStatusChange(log.exerciseId, 'completed')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all flex items-center gap-1 ${
                            log.status === 'completed'
                              ? 'bg-white text-emerald-700 shadow-xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" /> Done
                        </button>
                        <button
                          id={`status-modified-${log.exerciseId}`}
                          onClick={() => handleStatusChange(log.exerciseId, 'modified')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all flex items-center gap-1 ${
                            log.status === 'modified'
                              ? 'bg-white text-amber-700 shadow-xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3" /> Modified
                        </button>
                        <button
                          id={`status-skipped-${log.exerciseId}`}
                          onClick={() => handleStatusChange(log.exerciseId, 'skipped')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all flex items-center gap-1 ${
                            log.status === 'skipped'
                              ? 'bg-white text-red-600 shadow-xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          <XCircle className="w-3 h-3" /> Skipped
                        </button>
                      </div>

                      <button
                        onClick={() => onOpenVideo(exDef)}
                        className="px-2.5 py-1.5 bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 border border-slate-900/[0.1] hover:border-red-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <Youtube className="w-3.5 h-3.5 text-red-600" /> Form
                      </button>

                      <button
                        onClick={() => setExpandedExerciseId(isExpanded ? '' : log.exerciseId)}
                        className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors"
                        aria-label="Toggle sets"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Mandatory Explanation Note when Modified / Skipped */}
                  {log.status !== 'completed' && (
                    <div className="px-5 py-3.5 bg-amber-50/70 border-b border-amber-200/80 space-y-1.5">
                      <label className="block text-[11px] font-bold text-amber-900 uppercase tracking-wider">
                        Required Note — What did you do instead?
                      </label>
                      <input
                        id={`note-input-${log.exerciseId}`}
                        type="text"
                        value={log.modifiedNotes || ''}
                        onChange={(e) => handleNoteChange(log.exerciseId, e.target.value)}
                        placeholder={
                          log.status === 'modified'
                            ? 'e.g., Completed 2 of 3 sets @ 20kg due to shoulder tightness'
                            : 'e.g., Swapped for banded chest flys 3x15'
                        }
                        className="w-full input-pro px-3 py-2 text-xs font-medium bg-white"
                      />
                    </div>
                  )}

                  {/* Set-by-Set Logging Table */}
                  {isExpanded && log.status !== 'skipped' && (
                    <div className="px-5 py-4 space-y-3.5">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-900/[0.07]">
                              <th className="pb-2.5 pl-1 w-16">Set</th>
                              <th className="pb-2.5">Target</th>
                              {!hideWeight && <th className="pb-2.5">Mass ({exDef.weightUnit || 'kg'})</th>}
                              <th className="pb-2.5">{isTimed ? 'Time (Min : Sec)' : 'Actual Reps'}</th>
                              <th className="pb-2.5 text-center w-16">Done</th>
                              <th className="pb-2.5 text-right pr-1 w-10" />
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-900/[0.05] font-mono tabular-nums">
                            {log.sets.map((s, sIdx) => (
                              <tr
                                key={sIdx}
                                className={`transition-colors ${s.completed ? 'bg-emerald-50/45' : 'hover:bg-[#fafaf8]'}`}
                              >
                                <td className="py-2.5 pl-1 font-bold text-slate-500">
                                  {s.setNumber}
                                </td>
                                <td className="py-2.5 font-sans">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <input
                                      type="text"
                                      value={s.targetReps}
                                      onChange={(e) =>
                                        handleUpdateSetVal(log.exerciseId, sIdx, 'targetReps', e.target.value)
                                      }
                                      title="Target Reps / Distance"
                                      className="w-16 input-pro px-2 py-1 text-xs font-mono font-medium"
                                    />
                                    {!hideWeight && (
                                      <div className="flex items-center gap-1">
                                        <span className="text-slate-400 text-[11px]">@</span>
                                        <input
                                          type="number"
                                          value={s.targetWeight}
                                          onChange={(e) =>
                                            handleUpdateSetVal(
                                              log.exerciseId,
                                              sIdx,
                                              'targetWeight',
                                              parseFloat(e.target.value) || 0
                                            )
                                          }
                                          title="Target Mass"
                                          className="w-16 input-pro px-2 py-1 text-xs font-mono font-semibold"
                                        />
                                        <span className="text-[11px] text-slate-400 font-mono">
                                          {exDef.weightUnit || 'kg'}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </td>
                                {!hideWeight && (
                                  <td className="py-2.5">
                                    <input
                                      type="number"
                                      value={s.actualWeight}
                                      onChange={(e) =>
                                        handleUpdateSetVal(
                                          log.exerciseId,
                                          sIdx,
                                          'actualWeight',
                                          parseFloat(e.target.value) || 0
                                        )
                                      }
                                      className="w-20 input-pro px-2.5 py-1.5 text-xs font-bold"
                                    />
                                  </td>
                                )}
                                <td className="py-2.5">
                                  {isTimed ? (
                                    <div className="flex items-center gap-1 font-mono">
                                      <input
                                        type="number"
                                        min="0"
                                        max="999"
                                        value={s.actualMinutes ?? 0}
                                        onChange={(e) =>
                                          handleUpdateSetVal(
                                            log.exerciseId,
                                            sIdx,
                                            'actualMinutes',
                                            parseInt(e.target.value, 10) || 0
                                          )
                                        }
                                        className="w-12 input-pro px-1.5 py-1.5 text-xs font-bold text-center"
                                      />
                                      <span className="text-[11px] font-sans text-slate-400 font-semibold">m</span>
                                      <span className="text-slate-300">:</span>
                                      <input
                                        type="number"
                                        min="0"
                                        max="59"
                                        value={s.actualSeconds ?? 0}
                                        onChange={(e) => {
                                          const val = Math.min(59, Math.max(0, parseInt(e.target.value, 10) || 0));
                                          handleUpdateSetVal(log.exerciseId, sIdx, 'actualSeconds', val);
                                        }}
                                        className="w-12 input-pro px-1.5 py-1.5 text-xs font-bold text-center"
                                      />
                                      <span className="text-[11px] font-sans text-slate-400 font-semibold">s</span>
                                    </div>
                                  ) : (
                                    <input
                                      type="number"
                                      value={s.actualReps}
                                      onChange={(e) =>
                                        handleUpdateSetVal(
                                          log.exerciseId,
                                          sIdx,
                                          'actualReps',
                                          parseInt(e.target.value, 10) || 0
                                        )
                                      }
                                      className="w-20 input-pro px-2.5 py-1.5 text-xs font-bold"
                                    />
                                  )}
                                </td>
                                <td className="py-2.5 text-center">
                                  <button
                                    onClick={() => handleToggleSet(log.exerciseId, sIdx)}
                                    className={`w-7 h-7 rounded-lg flex items-center justify-center mx-auto transition-all ${
                                      s.completed
                                        ? 'bg-emerald-600 text-white shadow-xs'
                                        : 'bg-white text-slate-300 border border-slate-900/[0.15] hover:border-slate-900/40 hover:text-slate-600'
                                    }`}
                                    aria-label={`Mark set ${s.setNumber} complete`}
                                  >
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  </button>
                                </td>
                                <td className="py-2.5 text-right pr-1">
                                  {log.sets.length > 1 && (
                                    <button
                                      onClick={() => handleRemoveSet(log.exerciseId, sIdx)}
                                      className="text-slate-300 hover:text-red-600 transition-colors p-1 rounded-md"
                                      title="Remove Set"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-900/[0.06]">
                        <button
                          onClick={() => handleAddSet(log.exerciseId)}
                          className="px-3 py-1.5 bg-[#f6f6f3] hover:bg-slate-200/70 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Set
                        </button>

                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {hideWeight ? (
                            <span>
                              Completed{' '}
                              <strong className="text-[#111318]">
                                {doneSets}/{log.sets.length}
                              </strong>
                            </span>
                          ) : (
                            <span>
                              Volume{' '}
                              <strong className="text-[#111318]">
                                {log.totalVolume.toLocaleString()} {exDef.weightUnit || 'kg'}
                              </strong>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Progressive Strength & Stamina Recommendations Modal */}
      <ProgressionModal
        isOpen={showProgressionModal}
        onClose={() => {
          const wasFinishedSession = !!sessionSummaryStats;
          setShowProgressionModal(false);
          setProgressionSuggestions(getProgressionSuggestions());
          if (wasFinishedSession) {
            onWorkoutFinished();
          }
        }}
        suggestions={progressionSuggestions}
        plan={allPlans[progressionSuggestions[0]?.planEnvironment || activeEnv] || plan}
        onPlanUpdated={(updated) => {
          onPlanUpdated(updated);
          setProgressionSuggestions(getProgressionSuggestions());
        }}
        onOpenVideo={onOpenVideo}
        sessionStats={sessionSummaryStats || undefined}
      />
    </div>
  );
};
