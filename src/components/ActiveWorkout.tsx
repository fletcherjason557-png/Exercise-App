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
  Save, 
  RotateCcw, 
  Info, 
  Sparkles,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Home,
  Zap,
  Radio,
  Timer
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { WorkoutPlan, WorkoutSession, ExerciseSessionLog, CompletionStatus, Exercise, ExerciseSuggestion, PlanEnvironment, isNoWeightExercise, isTimedCardioExercise, formatSetDuration } from '../types';
import { GYMPROLUXE_RESISTANCE_GUIDE } from '../data/defaultPlans';
import { getActiveSession, saveActiveSession, saveWorkoutSession, getWorkoutSessions, getProgressionSuggestions, saveProgressionSuggestions } from '../utils/storage';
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
  const [progressionSuggestions, setProgressionSuggestions] = useState<ExerciseSuggestion[]>(() => getProgressionSuggestions());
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
      // Continuous wall-clock elapsed time calculation
      const startMs = new Date(saved.startTime).getTime();
      const currentMs = Date.now();
      const diffSecs = Math.max(0, Math.floor((currentMs - startMs) / 1000));
      setElapsedSeconds(diffSecs);
    }
  }, []);

  // Continuous Workout Timer: Runs continuously regardless of whether the web page is open, hidden, or closed
  useEffect(() => {
    if (!activeSession || activeSession.isFinished) {
      document.title = 'IronLog Pro - Gym Workout Tracker';
      return;
    }

    const syncContinuousTimer = () => {
      if (activeSession.startTime) {
        const startMs = new Date(activeSession.startTime).getTime();
        const currentMs = Date.now();
        const diffSecs = Math.max(0, Math.floor((currentMs - startMs) / 1000));
        setElapsedSeconds(diffSecs);
        document.title = `[${formatDuration(diffSecs)}] ${activeSession.dayName} • IronLog Pro`;
      }
    };

    // Immediate initial sync
    syncContinuousTimer();

    // 1-second continuous tick
    const interval = setInterval(syncContinuousTimer, 1000);

    // Visibility and focus re-sync (when user switches tabs or reopens browser/screen)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        syncContinuousTimer();
      }
    };
    const handleFocus = () => {
      syncContinuousTimer();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('pageshow', handleFocus);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('pageshow', handleFocus);
      document.title = 'IronLog Pro - Gym Workout Tracker';
    };
  }, [activeSession?.startTime, activeSession?.isFinished, activeSession?.dayName, formatDuration]);

  // Persist session state to localStorage
  useEffect(() => {
    if (activeSession && !activeSession.isFinished) {
      const currentMs = Date.now();
      const startMs = new Date(activeSession.startTime).getTime();
      const trueDiff = Math.max(0, Math.floor((currentMs - startMs) / 1000));
      const updated = {
        ...activeSession,
        durationSeconds: trueDiff,
      };
      saveActiveSession(updated);
    }
  }, [activeSession, elapsedSeconds]);

  // Start a new workout session for selected day
  const handleStartWorkout = (dayIdToStart: string) => {
    const day = plan.days.find((d) => d.id === dayIdToStart);
    if (!day) return;

    // Fetch previous completed or recorded sessions
    const previousSessions = getWorkoutSessions();
    let transferredCount = 0;

    const initialLogs: ExerciseSessionLog[] = day.exercises.map((ex) => {
      // Find matching log from previous session
      let pastLog: ExerciseSessionLog | undefined;

      // 1. Try finding in the most recent session for this specific day
      const lastSessionForDay = previousSessions.find(
        (s) => (s.dayId === day.id || s.dayName.toLowerCase().trim() === day.name.toLowerCase().trim()) && s.exerciseLogs && s.exerciseLogs.length > 0
      );
      if (lastSessionForDay) {
        pastLog = lastSessionForDay.exerciseLogs.find(
          (l) => l.exerciseId === ex.id || l.exerciseName.toLowerCase().trim() === ex.name.toLowerCase().trim()
        );
      }

      // 2. Fallback to any past session containing this exercise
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
          // Use set at idx if available, otherwise use the last set from pastLog (final set)
          const pastSet = pastLog.sets[idx] || pastLog.sets[pastLog.sets.length - 1];
          return {
            setNumber: idx + 1,
            targetReps: pastSet.targetReps || ex.targetReps,
            targetWeight: pastSet.targetWeight !== undefined ? pastSet.targetWeight : (ex.targetWeight || 0),
            actualReps: pastSet.actualReps !== undefined ? pastSet.actualReps : (parseInt(ex.targetReps.split('-')[0], 10) || 10),
            actualWeight: pastSet.actualWeight !== undefined ? pastSet.actualWeight : (ex.targetWeight || 0),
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
        status: 'completed', // Default status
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
      setTransferredNotice(`Transferred weights, reps & time from previous session (${transferredCount} exercise${transferredCount > 1 ? 's' : ''})`);
    } else {
      setTransferredNotice(null);
    }
  };

  // Update Status for an Exercise
  const handleStatusChange = (exerciseId: string, status: CompletionStatus) => {
    if (!activeSession) return;

    const updatedLogs = activeSession.exerciseLogs.map((log) => {
      if (log.exerciseId === exerciseId) {
        return {
          ...log,
          status,
          // If status is completed, clear modified note warning if set
        };
      }
      return log;
    });

    setActiveSession({
      ...activeSession,
      exerciseLogs: updatedLogs,
    });
    setValidationError(null);
  };

  // Update Modified / Skipped Note
  const handleNoteChange = (exerciseId: string, note: string) => {
    if (!activeSession) return;

    const updatedLogs = activeSession.exerciseLogs.map((log) => {
      if (log.exerciseId === exerciseId) {
        return {
          ...log,
          modifiedNotes: note,
        };
      }
      return log;
    });

    setActiveSession({
      ...activeSession,
      exerciseLogs: updatedLogs,
    });
    setValidationError(null);
  };

  // Toggle individual Set completion
  const handleToggleSet = (exerciseId: string, setIdx: number) => {
    if (!activeSession) return;

    const updatedLogs = activeSession.exerciseLogs.map((log) => {
      if (log.exerciseId === exerciseId) {
        const newSets = [...log.sets];
        newSets[setIdx] = {
          ...newSets[setIdx],
          completed: !newSets[setIdx].completed,
        };

        // Recalculate exercise volume
        const totalVol = newSets.reduce((sum, s) => {
          return s.completed ? sum + s.actualWeight * s.actualReps : sum;
        }, 0);

        return {
          ...log,
          sets: newSets,
          totalVolume: totalVol,
        };
      }
      return log;
    });

    setActiveSession({
      ...activeSession,
      exerciseLogs: updatedLogs,
    });
  };

  // Modify Set actual reps, weight, target, or time
  const handleUpdateSetVal = (
    exerciseId: string, 
    setIdx: number, 
    field: 'actualWeight' | 'actualReps' | 'targetWeight' | 'targetReps' | 'actualMinutes' | 'actualSeconds', 
    value: any
  ) => {
    if (!activeSession) return;

    const updatedLogs = activeSession.exerciseLogs.map((log) => {
      if (log.exerciseId === exerciseId) {
        const newSets = [...log.sets];
        newSets[setIdx] = {
          ...newSets[setIdx],
          [field]: field === 'targetReps' ? String(value) : (typeof value === 'number' ? Math.max(0, value) : value),
        };

        const totalVol = newSets.reduce((sum, s) => {
          return s.completed ? sum + (s.actualWeight || 0) * (s.actualReps || 0) : sum;
        }, 0);

        return {
          ...log,
          sets: newSets,
          totalVolume: totalVol,
        };
      }
      return log;
    });

    setActiveSession({
      ...activeSession,
      exerciseLogs: updatedLogs,
    });
  };

  // Add extra set to an exercise during workout
  const handleAddSet = (exerciseId: string) => {
    if (!activeSession) return;

    const updatedLogs = activeSession.exerciseLogs.map((log) => {
      if (log.exerciseId === exerciseId) {
        const lastSet = log.sets[log.sets.length - 1];
        const newSetNumber = log.sets.length + 1;
        const newSets = [
          ...log.sets,
          {
            setNumber: newSetNumber,
            targetReps: lastSet?.targetReps || '10',
            targetWeight: lastSet?.targetWeight || 0,
            actualReps: lastSet?.actualReps || 10,
            actualWeight: lastSet?.actualWeight || 0,
            actualMinutes: lastSet?.actualMinutes || 0,
            actualSeconds: lastSet?.actualSeconds || 0,
            completed: false,
          },
        ];
        return {
          ...log,
          sets: newSets,
        };
      }
      return log;
    });

    setActiveSession({
      ...activeSession,
      exerciseLogs: updatedLogs,
    });
  };

  // Remove set from an exercise
  const handleRemoveSet = (exerciseId: string, setIdx: number) => {
    if (!activeSession) return;

    const updatedLogs = activeSession.exerciseLogs.map((log) => {
      if (log.exerciseId === exerciseId && log.sets.length > 1) {
        const newSets = log.sets.filter((_, idx) => idx !== setIdx).map((s, idx) => ({
          ...s,
          setNumber: idx + 1,
        }));

        const totalVol = newSets.reduce((sum, s) => {
          return s.completed ? sum + s.actualWeight * s.actualReps : sum;
        }, 0);

        return {
          ...log,
          sets: newSets,
          totalVolume: totalVol,
        };
      }
      return log;
    });

    setActiveSession({
      ...activeSession,
      exerciseLogs: updatedLogs,
    });
  };

  // Validate & Finish Workout
  const handleFinishWorkout = () => {
    if (!activeSession) return;

    // REQUIREMENT: Check if user has stated notes for modified or skipped exercises
    const invalidExercise = activeSession.exerciseLogs.find((log) => {
      if (log.status !== 'completed') {
        return !log.modifiedNotes || log.modifiedNotes.trim().length === 0;
      }
      return false;
    });

    if (invalidExercise) {
      setValidationError(
        `Requirement Unmet: For exercise "${invalidExercise.exerciseName}", you marked it as ${
          invalidExercise.status === 'modified' ? 'Partially Done/Modified' : 'Skipped/Not Done'
        }. You MUST state what you have actually done or why it was changed.`
      );
      // Automatically expand that exercise
      setExpandedExerciseId(invalidExercise.exerciseId);
      return;
    }

    // Finalize session with strictly continuous wall-clock duration
    const trueDuration = Math.max(1, Math.floor((Date.now() - new Date(activeSession.startTime).getTime()) / 1000));
    const finishedSession: WorkoutSession = {
      ...activeSession,
      endTime: new Date().toISOString(),
      durationSeconds: trueDuration,
      isFinished: true,
    };

    saveWorkoutSession(finishedSession);
    saveActiveSession(null);

    // Generate progressive strength and stamina recommendations for next session
    const sessionPlan = allPlans[finishedSession.environment || activeEnv] || plan;
    const progressiveSuggestions = generateProgressionSuggestions(finishedSession, sessionPlan);
    saveProgressionSuggestions(progressiveSuggestions);
    setProgressionSuggestions(progressiveSuggestions);

    const stats = {
      dayName: activeSession.dayName,
      durationFormatted: formatDuration(trueDuration),
      volume: totalVolumeCalculated,
      completedCount: activeSession.exerciseLogs.filter((l) => l.status === 'completed').length,
      totalCount: activeSession.exerciseLogs.length,
    };
    setSessionSummaryStats(stats);
    setShowProgressionModal(true);

    setActiveSession(null);
    setElapsedSeconds(0);
    document.title = 'IronLog Pro - Gym Workout Tracker';

    // Trigger celebratory confetti
    try {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    } catch (e) {
      console.log('Confetti effect triggered');
    }
  };

  const handleCancelWorkout = () => {
    if (confirm('Cancel current workout session? Logged data for this session will be discarded.')) {
      saveActiveSession(null);
      setActiveSession(null);
      setElapsedSeconds(0);
      setValidationError(null);
      document.title = 'IronLog Pro - Gym Workout Tracker';
    }
  };

  // Open progression recommendations on demand for current day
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

  // Current Day object (falls back to session's plan if an active session is running)
  const activeSessionEnv: PlanEnvironment = activeSession?.environment || activeEnv;
  const activeSessionPlan = activeSession ? (allPlans[activeSessionEnv] || plan) : plan;
  const isSessionHome = activeSessionEnv === 'home';
  const currentDay = activeSessionPlan.days.find((d) => d.id === (activeSession ? activeSession.dayId : selectedDayId)) || activeSessionPlan.days[0];

  // Total session statistics
  const totalVolumeCalculated = activeSession
    ? activeSession.exerciseLogs.reduce((acc, log) => acc + log.totalVolume, 0)
    : 0;

  const totalExercises = activeSession ? activeSession.exerciseLogs.length : 0;
  const completedExercisesCount = activeSession
    ? activeSession.exerciseLogs.filter((log) => log.status === 'completed').length
    : 0;

  const envSuggestions = progressionSuggestions.filter((s) => (s.planEnvironment || 'gym') === activeEnv);
  const pendingSuggestionsCount = envSuggestions.filter((s) => s.status === 'pending').length;
  const acceptedSuggestionsCount = envSuggestions.filter((s) => s.status === 'accepted').length;

  return (
    <div className="space-y-5 pb-12 text-slate-900">
      {/* Top Banner & Day Selector if no active session */}
      {!activeSession ? (
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm text-slate-900">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-widest border ${
                  isHome
                    ? 'bg-teal-50 text-teal-700 border-teal-200'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                }`}>
                  {isHome ? <Home className="w-3.5 h-3.5" /> : <Dumbbell className="w-3.5 h-3.5" />}
                  {isHome ? 'Gymproluxe All-In-One · Home Routine' : 'Select Gym Workout Routine'}
                </span>
                <button
                  onClick={() => onSwitchEnv(isHome ? 'gym' : 'home')}
                  className="text-[10px] font-bold text-slate-500 hover:text-slate-800 underline underline-offset-2"
                >
                  Switch to {isHome ? 'Gym Plan' : 'Home (Gymproluxe) Plan'}
                </button>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-2 tracking-tight">
                {isHome ? 'Gymproluxe Home Training Session' : 'Hypertrophy Training Session'}
              </h2>
              <p className="text-slate-500 text-xs mt-1 max-w-2xl">
                {isHome
                  ? 'Train at home with your Gymproluxe All-In-One Portable Gym. Log band resistance in kg mass just like weights, with attachment setup cues and official video form guides.'
                  : 'Select your workout routine below to launch your interactive session. Includes embedded YouTube video form guides, continuous session timer, and progressive overload tracking.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
              <button
                id="view-progressions-btn"
                onClick={() => handleOpenManualProgressions(selectedDayId)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded border border-slate-300 transition-all flex items-center gap-1.5"
                title="Review progressive strength & stamina exercises"
              >
                <Sparkles className={`w-4 h-4 ${isHome ? 'text-teal-600' : 'text-indigo-600'}`} /> Progression Suggestions
                {pendingSuggestionsCount > 0 && (
                  <span className={`px-1.5 py-0.2 rounded-full text-white text-[10px] font-bold ${isHome ? 'bg-teal-600' : 'bg-indigo-600'}`}>
                    {pendingSuggestionsCount}
                  </span>
                )}
              </button>

              <button
                id="start-selected-workout-btn"
                onClick={() => handleStartWorkout(selectedDayId)}
                className={`px-5 py-2.5 text-white font-bold text-xs rounded shadow transition-all flex items-center justify-center gap-2 ${
                  isHome ? 'bg-teal-600 hover:bg-teal-700' : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                <Play className="w-4 h-4 fill-current" /> Launch {isHome ? 'Home' : 'Workout'} Session
              </button>
            </div>
          </div>

          {/* Gymproluxe Mass Logging Reference Strip (Home Mode) */}
          {isHome && (
            <div className="mt-4 px-3.5 py-2.5 bg-teal-50/70 border border-teal-200 rounded-lg flex flex-wrap items-center justify-between gap-2 text-[11px] text-teal-900">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold uppercase tracking-wider text-[10px] text-teal-700 bg-white px-2 py-0.5 rounded border border-teal-200">
                  Mass Reference
                </span>
                <span className="font-medium">{GYMPROLUXE_RESISTANCE_GUIDE.summary}</span>
              </div>
              <span className="text-[10px] text-teal-700 font-semibold">
                Log combined resistance mass in kg/lbs
              </span>
            </div>
          )}

          {/* Progression Banner if recommendations exist for this environment */}
          {envSuggestions.length > 0 && (
            <div className="mt-4 p-3 bg-gradient-to-r from-indigo-50/90 to-purple-50/90 border border-indigo-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-indigo-950 flex items-center gap-2">
                    Smart Exercise Progressions Ready
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200">
                      Strength & Stamina
                    </span>
                  </h4>
                  <p className="text-[11px] text-indigo-700 mt-0.5">
                    Tailored {isHome ? 'Gymproluxe ' : ''}exercise upgrades with video guides available ({pendingSuggestionsCount} pending review, {acceptedSuggestionsCount} replaced in routine).
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setSessionSummaryStats(null);
                  setShowProgressionModal(true);
                }}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded shadow-xs transition-colors shrink-0 flex items-center gap-1.5 self-start sm:self-auto"
              >
                Review & Replace Exercises <ChevronDown className="w-3.5 h-3.5 -rotate-90" />
              </button>
            </div>
          )}

          {/* Days Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
            {plan.days.map((day) => {
              const isSelected = day.id === selectedDayId;
              return (
                <div
                  key={day.id}
                  onClick={() => setSelectedDayId(day.id)}
                  className={`p-4 rounded border cursor-pointer transition-all ${
                    isSelected
                      ? isHome
                        ? 'bg-teal-50/80 border-2 border-teal-600 shadow-sm'
                        : 'bg-indigo-50/80 border-2 border-indigo-600 shadow-sm'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      isSelected
                        ? isHome
                          ? 'bg-teal-600 text-white'
                          : 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}>
                      {day.exercises.length} Exercises
                    </span>
                    {isSelected && <Check className={`w-4 h-4 stroke-[3] ${isHome ? 'text-teal-600' : 'text-indigo-600'}`} />}
                  </div>
                  <h3 className={`font-bold text-sm ${isSelected ? (isHome ? 'text-teal-950' : 'text-indigo-950') : 'text-slate-800'}`}>{day.name}</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{day.description || 'Custom workout routine.'}</p>
                </div>
              );
            })}
          </div>

          {/* Day Exercise Preview */}
          {currentDay && (
            <div className="mt-6 pt-5 border-t border-slate-100">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                Exercise Lineup for {currentDay.name}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {currentDay.exercises.map((ex) => (
                  <div key={ex.id} className="p-3 bg-slate-50/70 rounded border border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 truncate">{ex.name}</div>
                      <div className="text-[10px] text-slate-500 font-medium">
                        {ex.targetSets} sets × {ex.targetReps} {ex.targetWeight && !isNoWeightExercise(ex.name) ? `@ ${ex.targetWeight} ${ex.weightUnit}` : ''}
                      </div>
                      {ex.equipmentSetup && (
                        <div className="mt-1">
                          <span className="inline-block text-[9px] font-bold px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                            {ex.equipmentSetup}
                          </span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenVideo(ex);
                      }}
                      className="px-2 py-1 text-red-600 bg-red-50 hover:bg-red-100 rounded border border-red-200 text-[10px] font-bold flex items-center gap-1 transition-colors shrink-0"
                      title="Watch YouTube Form Video"
                    >
                      <Youtube className="w-3.5 h-3.5" /> Video
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ACTIVE WORKOUT TRACKER VIEW */
        <div className="space-y-4">
          {/* Active Workout Floating Header */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm sticky top-16 z-30 backdrop-blur-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">
                    Active Session in Progress
                  </span>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${
                    isSessionHome
                      ? 'bg-teal-50 text-teal-700 border-teal-200'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  }`}>
                    {isSessionHome ? <Home className="w-3 h-3" /> : <Dumbbell className="w-3 h-3" />}
                    {isSessionHome ? 'Home · Gymproluxe' : 'Gym'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold border border-indigo-200">
                    <Radio className="w-3 h-3 text-indigo-600 animate-pulse" />
                    Continuous Background Timer
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">{activeSession.dayName}</h2>
                <p className="text-[10px] text-slate-400 font-medium">
                  Started at {new Date(activeSession.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} &bull; Timer runs continuously even if page is closed or hidden
                </p>
              </div>

              {/* Workout Stats & Controls */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="bg-slate-50 px-3 py-1.5 rounded border border-slate-200 text-center">
                  <div className="text-[9px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1 justify-center">
                    <Clock className="w-3 h-3 text-indigo-600" /> Duration
                  </div>
                  <div className="text-base font-mono font-bold text-slate-900">{formatDuration(elapsedSeconds)}</div>
                </div>

                <div className="bg-slate-50 px-3 py-1.5 rounded border border-slate-200 text-center">
                  <div className="text-[9px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1 justify-center">
                    <Flame className="w-3 h-3 text-amber-500" /> Volume
                  </div>
                  <div className="text-base font-mono font-bold text-slate-900">{totalVolumeCalculated.toLocaleString()} kg</div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    id="finish-workout-btn"
                    onClick={handleFinishWorkout}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded shadow-sm transition-all flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Finish Workout
                  </button>
                  <button
                    onClick={handleCancelWorkout}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded transition-colors"
                    title="Cancel Workout"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Compact Mass Guide during Home Session */}
            {isSessionHome && (
              <div className="mt-2.5 px-3 py-1.5 bg-teal-50/70 border border-teal-200 rounded text-[11px] text-teal-800 font-medium flex items-center justify-between flex-wrap gap-2">
                <span><strong>Gymproluxe Mass Key:</strong> {GYMPROLUXE_RESISTANCE_GUIDE.summary}</span>
              </div>
            )}

            {/* Validation Error Box */}
            {validationError && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-xs font-medium flex items-start gap-2.5 animate-in fade-in duration-200">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="font-bold text-red-800">Completion Requirement Notice</div>
                  <p className="mt-0.5 text-[11px]">{validationError}</p>
                </div>
              </div>
            )}

            {/* Previous Session Data Transferred Banner */}
            {transferredNotice && !validationError && (
              <div className="mt-3 p-2.5 bg-indigo-50/90 border border-indigo-200/80 rounded text-indigo-900 text-xs font-medium flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>{transferredNotice}</span>
                </div>
                <button
                  onClick={() => setTransferredNotice(null)}
                  className="text-indigo-600 hover:text-indigo-900 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-indigo-100 hover:bg-indigo-200 rounded transition-colors"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>

          {/* Exercise Logs Checklist */}
          <div className="space-y-3">
            {activeSession.exerciseLogs.map((log, exIndex) => {
              // Find matching exercise definition across current day or all plans for YouTube URL/Notes/Setup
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

              return (
                <div
                  key={log.exerciseId}
                  className={`bg-white border rounded-lg overflow-hidden shadow-sm transition-all ${
                    log.status === 'completed'
                      ? 'border-slate-200'
                      : log.status === 'modified'
                      ? 'border-amber-300 bg-amber-50/20'
                      : 'border-red-300 bg-red-50/20'
                  }`}
                >
                  {/* Exercise Card Header */}
                  <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/50">
                    <div className="flex items-start gap-3">
                      <div className="text-slate-400 font-mono text-xs font-bold pt-0.5">#{exIndex + 1}</div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-slate-800">{log.exerciseName}</h3>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                            {log.category}
                          </span>
                          {exDef.equipmentSetup && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                              {exDef.equipmentSetup}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Target: {log.sets.length} sets × {exDef.targetReps} {exDef.targetWeight && !isNoWeightExercise(log.exerciseName) ? `@ ${exDef.targetWeight} ${exDef.weightUnit}` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Actions: YouTube Video & Expand toggle */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onOpenVideo(exDef)}
                        className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded text-[11px] font-semibold flex items-center gap-1 transition-colors"
                      >
                        <Youtube className="w-3.5 h-3.5 text-red-600" /> Watch Video
                      </button>

                      <button
                        onClick={() => setExpandedExerciseId(isExpanded ? '' : log.exerciseId)}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Mandatory Completion Status Requirement Bar */}
                  <div className="px-4 py-2 bg-slate-100/60 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-indigo-600" /> Completion Status:
                    </div>

                    {/* Requirement Status Pills */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        id={`status-completed-${log.exerciseId}`}
                        onClick={() => handleStatusChange(log.exerciseId, 'completed')}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all flex items-center gap-1 border ${
                          log.status === 'completed'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" /> Fully Done
                      </button>

                      <button
                        id={`status-modified-${log.exerciseId}`}
                        onClick={() => handleStatusChange(log.exerciseId, 'modified')}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all flex items-center gap-1 border ${
                          log.status === 'modified'
                            ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <AlertTriangle className="w-3 h-3" /> Partial / Alt
                      </button>

                      <button
                        id={`status-skipped-${log.exerciseId}`}
                        onClick={() => handleStatusChange(log.exerciseId, 'skipped')}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all flex items-center gap-1 border ${
                          log.status === 'skipped'
                            ? 'bg-red-600 text-white border-red-600 shadow-sm'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <XCircle className="w-3 h-3" /> Skipped
                      </button>
                    </div>
                  </div>

                  {/* MANDATORY EXPLANATION NOTE INPUT (Appears if status !== 'completed') */}
                  {log.status !== 'completed' && (
                    <div className="p-3 bg-amber-50 border-b border-amber-200 space-y-1.5">
                      <label className="block text-[10px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-600" /> State What You Have Done (Mandatory):
                      </label>
                      <input
                        id={`note-input-${log.exerciseId}`}
                        type="text"
                        value={log.modifiedNotes || ''}
                        onChange={(e) => handleNoteChange(log.exerciseId, e.target.value)}
                        placeholder={
                          log.status === 'modified'
                            ? 'e.g., Completed 2 out of 3 sets @ 20kg due to shoulder tightness'
                            : 'e.g., Skipped barbell bench and substituted with cable chest press 3x12'
                        }
                        className="w-full bg-white border border-amber-300 rounded px-3 py-1.5 text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-600"
                      />
                    </div>
                  )}

                  {/* Set-by-Set Logging Table */}
                  {isExpanded && log.status !== 'skipped' && (() => {
                    const hideWeight = isNoWeightExercise(log.exerciseName);
                    const isTimed = isTimedCardioExercise(log.exerciseName);
                    return (
                      <div className="p-4 space-y-3">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs text-slate-700">
                            <thead>
                              <tr className="text-[10px] uppercase font-bold tracking-wider text-slate-400 bg-slate-50 border-b border-slate-200">
                                <th className="py-2 pl-2">Set</th>
                                <th className="py-2">Target (Editable)</th>
                                {!hideWeight && <th className="py-2">Actual Weight ({exDef.weightUnit || 'kg'})</th>}
                                <th className="py-2">{isTimed ? 'Actual Time (Min : Sec)' : 'Actual Reps'}</th>
                                <th className="py-2 text-center">Done</th>
                                <th className="py-2 text-right pr-2">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-mono">
                              {log.sets.map((s, sIdx) => (
                                <tr key={sIdx} className={s.completed ? 'bg-emerald-50/40' : ''}>
                                  <td className="py-2 pl-2 font-bold text-slate-500">Set {s.setNumber}</td>
                                  <td className="py-2 text-slate-500 font-sans">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <input
                                        type="text"
                                        value={s.targetReps}
                                        onChange={(e) => handleUpdateSetVal(log.exerciseId, sIdx, 'targetReps', e.target.value)}
                                        title="Target Reps / Time / Distance"
                                        className="w-16 bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs text-slate-800 font-medium focus:border-indigo-600 focus:outline-none"
                                      />
                                      {!hideWeight && (
                                        <div className="flex items-center gap-1">
                                          <span className="text-slate-400 text-[10px]">@</span>
                                          <input
                                            type="number"
                                            value={s.targetWeight}
                                            onChange={(e) => handleUpdateSetVal(log.exerciseId, sIdx, 'targetWeight', parseFloat(e.target.value) || 0)}
                                            title="Target Weight"
                                            className="w-16 bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs text-slate-800 font-bold focus:border-indigo-600 focus:outline-none"
                                          />
                                          <span className="text-[10px] text-slate-400 font-mono">{exDef.weightUnit || 'kg'}</span>
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                  {!hideWeight && (
                                    <td className="py-2">
                                      <input
                                        type="number"
                                        value={s.actualWeight}
                                        onChange={(e) => handleUpdateSetVal(log.exerciseId, sIdx, 'actualWeight', parseFloat(e.target.value) || 0)}
                                        className="w-20 bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-bold"
                                      />
                                    </td>
                                  )}
                                  <td className="py-2">
                                    {isTimed ? (
                                      <div className="flex items-center gap-1 font-mono">
                                        <div className="flex items-center gap-0.5">
                                          <input
                                            type="number"
                                            min="0"
                                            max="999"
                                            value={s.actualMinutes ?? 0}
                                            onChange={(e) => handleUpdateSetVal(log.exerciseId, sIdx, 'actualMinutes', parseInt(e.target.value, 10) || 0)}
                                            className="w-12 bg-white border border-slate-200 rounded px-1.5 py-1 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-bold text-center"
                                          />
                                          <span className="text-[10px] font-sans text-slate-500 font-bold">m</span>
                                        </div>
                                        <span className="font-bold text-slate-400">:</span>
                                        <div className="flex items-center gap-0.5">
                                          <input
                                            type="number"
                                            min="0"
                                            max="59"
                                            value={s.actualSeconds ?? 0}
                                            onChange={(e) => {
                                              const val = Math.min(59, Math.max(0, parseInt(e.target.value, 10) || 0));
                                              handleUpdateSetVal(log.exerciseId, sIdx, 'actualSeconds', val);
                                            }}
                                            className="w-12 bg-white border border-slate-200 rounded px-1.5 py-1 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-bold text-center"
                                          />
                                          <span className="text-[10px] font-sans text-slate-500 font-bold">s</span>
                                        </div>
                                      </div>
                                    ) : (
                                      <input
                                        type="number"
                                        value={s.actualReps}
                                        onChange={(e) => handleUpdateSetVal(log.exerciseId, sIdx, 'actualReps', parseInt(e.target.value, 10) || 0)}
                                        className="w-20 bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-bold"
                                      />
                                    )}
                                  </td>
                                  <td className="py-2 text-center">
                                    <button
                                      onClick={() => handleToggleSet(log.exerciseId, sIdx)}
                                      className={`w-6 h-6 rounded flex items-center justify-center mx-auto transition-all ${
                                        s.completed
                                          ? 'bg-emerald-600 text-white font-bold shadow-sm'
                                          : 'bg-white text-slate-300 border border-slate-300 hover:text-slate-600'
                                      }`}
                                    >
                                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                                    </button>
                                  </td>
                                  <td className="py-2 text-right pr-2">
                                    {log.sets.length > 1 && (
                                      <button
                                        onClick={() => handleRemoveSet(log.exerciseId, sIdx)}
                                        className="text-slate-400 hover:text-red-600 transition-colors p-1"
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

                        {/* Add Extra Set Button */}
                        <div className="flex items-center justify-between pt-1">
                          <button
                            onClick={() => handleAddSet(log.exerciseId)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-bold flex items-center gap-1 transition-colors border border-slate-200"
                          >
                            <Plus className="w-3.5 h-3.5 text-indigo-600" /> Add Set
                          </button>

                          <div className="text-xs text-slate-500 font-mono">
                            {hideWeight ? (
                              <span>
                                Completed Sets:{' '}
                                <strong className="font-bold text-slate-900">
                                  {log.sets.filter((s) => s.completed).length} / {log.sets.length}
                                </strong>
                              </span>
                            ) : (
                              <span>
                                Exercise Volume:{' '}
                                <strong className="font-bold text-slate-900">{log.totalVolume.toLocaleString()} {exDef.weightUnit || 'kg'}</strong>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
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
