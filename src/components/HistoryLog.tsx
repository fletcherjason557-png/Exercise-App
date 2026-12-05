import React, { useState } from 'react';
import {
  Clock,
  Flame,
  Trash2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Youtube,
  Calendar,
  Sparkles,
  Dumbbell,
  Home,
} from 'lucide-react';
import {
  WorkoutSession,
  WorkoutPlan,
  Exercise,
  ExerciseSuggestion,
  PlanEnvironment,
  isNoWeightExercise,
  isTimedCardioExercise,
  formatSetDuration,
} from '../types';
import {
  getWorkoutSessions,
  deleteWorkoutSession,
  getProgressionSuggestions,
  saveProgressionSuggestions,
} from '../utils/storage';
import { generateProgressionSuggestions } from '../utils/progressionEngine';
import { ProgressionModal } from './ProgressionModal';

interface HistoryLogProps {
  plan: WorkoutPlan;
  allPlans: Record<PlanEnvironment, WorkoutPlan>;
  onPlanUpdated?: (updatedPlan: WorkoutPlan) => void;
  onOpenVideo: (exercise: Exercise) => void;
  onDataChanged: () => void;
}

function resolveSessionEnv(session: WorkoutSession): PlanEnvironment {
  if (session.environment === 'home' || session.environment === 'gym') {
    return session.environment;
  }
  if (session.planId.includes('home') || session.planId.includes('gymproluxe')) {
    return 'home';
  }
  return 'gym';
}

export const HistoryLog: React.FC<HistoryLogProps> = ({
  plan,
  allPlans,
  onPlanUpdated,
  onOpenVideo,
  onDataChanged,
}) => {
  const allSessions = getWorkoutSessions();
  const [envFilter, setEnvFilter] = useState<'all' | PlanEnvironment>('all');

  const sessions = allSessions.filter((s) => {
    if (envFilter === 'all') return true;
    return resolveSessionEnv(s) === envFilter;
  });

  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(allSessions[0]?.id || null);
  const [showProgressionModal, setShowProgressionModal] = useState(false);
  const [modalSuggestions, setModalSuggestions] = useState<ExerciseSuggestion[]>([]);
  const [modalPlan, setModalPlan] = useState<WorkoutPlan>(plan);
  const [modalSessionStats, setModalSessionStats] = useState<{
    dayName: string;
    durationFormatted: string;
    volume: number;
    completedCount: number;
    totalCount: number;
  } | null>(null);

  const handleOpenSessionProgressions = (session: WorkoutSession) => {
    const sessionEnv = resolveSessionEnv(session);
    const matchingPlan = allPlans[sessionEnv] || plan;
    const suggestions = generateProgressionSuggestions(session, matchingPlan);
    saveProgressionSuggestions(suggestions);
    setModalSuggestions(suggestions);
    setModalPlan(matchingPlan);

    const totalVol = session.exerciseLogs.reduce((acc, l) => acc + l.totalVolume, 0);
    const completedCount = session.exerciseLogs.filter((l) => l.status === 'completed').length;
    setModalSessionStats({
      dayName: session.dayName,
      durationFormatted: `${Math.floor(session.durationSeconds / 60)}m ${session.durationSeconds % 60}s`,
      volume: totalVol,
      completedCount,
      totalCount: session.exerciseLogs.length,
    });
    setShowProgressionModal(true);
  };

  const handleDeleteSession = (sessionId: string) => {
    if (confirm('Delete this workout session log permanently from history?')) {
      deleteWorkoutSession(sessionId);
      onDataChanged();
    }
  };

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}m ${s}s`;
  };

  const allExercisesFlat = [...allPlans.gym.days, ...allPlans.home.days].flatMap((d) => d.exercises);

  return (
    <div className="space-y-6 pb-12 text-[#111318]">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
            Training Archive
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111318]">
            Workout History
          </h1>
          <p className="text-sm text-slate-500">
            Review past Gym and Gymproluxe Home sessions, logged mass, and progression opportunities.
          </p>
        </div>

        <div className="flex items-center bg-[#f1f1ed] p-0.5 rounded-lg border border-slate-900/[0.06] self-start sm:self-auto">
          <button
            onClick={() => setEnvFilter('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              envFilter === 'all'
                ? 'bg-white text-[#111318] shadow-xs border border-slate-900/[0.06]'
                : 'text-slate-500 hover:text-slate-800 border border-transparent'
            }`}
          >
            All ({allSessions.length})
          </button>
          <button
            onClick={() => setEnvFilter('gym')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              envFilter === 'gym'
                ? 'bg-white text-[#111318] shadow-xs border border-slate-900/[0.06]'
                : 'text-slate-500 hover:text-slate-800 border border-transparent'
            }`}
          >
            <Dumbbell className="w-3.5 h-3.5" /> Gym
          </button>
          <button
            onClick={() => setEnvFilter('home')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              envFilter === 'home'
                ? 'bg-white text-teal-800 shadow-xs border border-teal-900/[0.1]'
                : 'text-slate-500 hover:text-slate-800 border border-transparent'
            }`}
          >
            <Home className="w-3.5 h-3.5" /> Home
          </button>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center">
          <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <h2 className="text-sm font-bold text-[#111318]">No Workout History Yet</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
            {allSessions.length === 0
              ? 'Complete a workout session in the Workout tab to see your detailed logs here.'
              : `No ${envFilter === 'home' ? 'Home (Gymproluxe)' : 'Gym'} sessions recorded yet.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {sessions.map((session) => {
            const isExpanded = expandedSessionId === session.id;
            const sessionEnv = resolveSessionEnv(session);
            const isHomeSession = sessionEnv === 'home';
            const dateFormatted = new Date(session.startTime).toLocaleDateString(undefined, {
              weekday: 'short',
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            const totalVol = session.exerciseLogs.reduce((acc, l) => acc + l.totalVolume, 0);
            const completedCount = session.exerciseLogs.filter((l) => l.status === 'completed').length;
            const totalEx = session.exerciseLogs.length;

            return (
              <div key={session.id} className="surface-card rounded-2xl overflow-hidden">
                {/* Session Summary Header */}
                <div
                  onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
                  className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer hover:bg-[#fafaf8] transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-[15px] font-bold text-[#111318] tracking-tight">{session.dayName}</h2>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                          isHomeSession
                            ? 'bg-teal-50 text-teal-800 border border-teal-900/[0.08]'
                            : 'bg-[#f1f1ed] text-slate-700'
                        }`}
                      >
                        {isHomeSession ? <Home className="w-3 h-3" /> : <Dumbbell className="w-3 h-3" />}
                        {isHomeSession ? 'Home · Gymproluxe' : 'Gym'}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                        {completedCount}/{totalEx} done
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">{dateFormatted}</div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-4">
                    <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {formatDuration(session.durationSeconds)}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 text-amber-500" />
                        <strong className="text-[#111318]">{totalVol.toLocaleString()}</strong> kg
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSession(session.id);
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Session Log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="p-1.5 text-slate-400">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expanded Session Details */}
                {isExpanded && (
                  <div className="border-t border-slate-900/[0.06] px-5 py-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#f6f6f3] rounded-xl border border-slate-900/[0.06]">
                      <div>
                        <div className="text-xs font-bold text-[#111318] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-slate-600" /> Progressive Overload Review
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Generate tailored {isHomeSession ? 'Gymproluxe ' : ''}strength and stamina upgrades from this session.
                        </p>
                      </div>
                      <button
                        onClick={() => handleOpenSessionProgressions(session)}
                        className="px-3.5 py-2 bg-[#111318] hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> View Progressions
                      </button>
                    </div>

                    <div className="divide-y divide-slate-900/[0.06]">
                      {session.exerciseLogs.map((log) => {
                        const exDef = allExercisesFlat.find(
                          (e) => e.id === log.exerciseId || e.name.toLowerCase() === log.exerciseName.toLowerCase()
                        ) || {
                          id: log.exerciseId,
                          name: log.exerciseName,
                          category: log.category,
                          targetSets: log.sets.length,
                          targetReps: '10',
                          targetWeight: 0,
                          weightUnit: 'kg' as const,
                          youtubeUrl: '',
                          youtubeVideoId: '',
                        };

                        const hideWeight = isNoWeightExercise(log.exerciseName);
                        const isTimed = isTimedCardioExercise(log.exerciseName);

                        return (
                          <div key={log.exerciseId} className="py-4 first:pt-1 last:pb-1 space-y-3">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-bold text-sm text-[#111318]">{log.exerciseName}</h3>
                                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#f1f1ed] text-slate-600">
                                  {log.category}
                                </span>
                                {exDef.equipmentSetup && (
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-900/[0.08]">
                                    {exDef.equipmentSetup}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                {log.status === 'completed' && (
                                  <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                                  </span>
                                )}
                                {log.status === 'modified' && (
                                  <span className="text-[11px] font-semibold text-amber-700 flex items-center gap-1">
                                    <AlertTriangle className="w-3.5 h-3.5" /> Modified
                                  </span>
                                )}
                                {log.status === 'skipped' && (
                                  <span className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                                    <XCircle className="w-3.5 h-3.5" /> Skipped
                                  </span>
                                )}

                                <button
                                  onClick={() => onOpenVideo(exDef)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Watch Form Video"
                                >
                                  <Youtube className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {log.modifiedNotes && (
                              <div className="px-3 py-2 bg-amber-50/70 border border-amber-200/80 rounded-lg text-xs text-amber-950">
                                <strong className="font-semibold">Note:</strong> “{log.modifiedNotes}”
                              </div>
                            )}

                            {log.status !== 'skipped' && log.sets.length > 0 && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs font-mono tabular-nums text-slate-700">
                                  <thead>
                                    <tr className="text-[10px] text-slate-400 uppercase tracking-wider border-b border-slate-900/[0.06]">
                                      <th className="pb-1.5 w-16">Set</th>
                                      {!hideWeight && <th className="pb-1.5">Mass</th>}
                                      <th className="pb-1.5">{isTimed ? 'Time' : 'Reps / Distance'}</th>
                                      {!hideWeight && <th className="pb-1.5">Volume</th>}
                                      <th className="pb-1.5 text-right">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-900/[0.04]">
                                    {log.sets.map((s, idx) => (
                                      <tr key={idx}>
                                        <td className="py-1.5 font-semibold text-slate-400">{s.setNumber}</td>
                                        {!hideWeight && (
                                          <td className="py-1.5 font-semibold text-[#111318]">
                                            {s.actualWeight} {exDef.weightUnit || 'kg'}
                                          </td>
                                        )}
                                        <td className="py-1.5">
                                          {isTimed
                                            ? formatSetDuration(s.actualMinutes, s.actualSeconds)
                                            : `${s.actualReps}${hideWeight ? '' : ' reps'}`}
                                        </td>
                                        {!hideWeight && (
                                          <td className="py-1.5 text-slate-600">
                                            {(s.completed ? s.actualWeight * s.actualReps : 0).toLocaleString()}{' '}
                                            {exDef.weightUnit || 'kg'}
                                          </td>
                                        )}
                                        <td className="py-1.5 text-right font-sans">
                                          {s.completed ? (
                                            <span className="text-emerald-700 font-semibold">Done</span>
                                          ) : (
                                            <span className="text-slate-400">Missed</span>
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Progression Modal */}
      <ProgressionModal
        isOpen={showProgressionModal}
        onClose={() => {
          setShowProgressionModal(false);
          onDataChanged();
        }}
        suggestions={modalSuggestions}
        plan={modalPlan}
        onPlanUpdated={(updated) => {
          if (onPlanUpdated) onPlanUpdated(updated);
          setModalPlan(updated);
          setModalSuggestions(getProgressionSuggestions());
          onDataChanged();
        }}
        onOpenVideo={onOpenVideo}
        sessionStats={modalSessionStats || undefined}
      />
    </div>
  );
};
