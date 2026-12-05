import React, { useState } from 'react';
import { 
  History, 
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
  Zap,
  Dumbbell
} from 'lucide-react';
import { WorkoutSession, WorkoutPlan, Exercise, ExerciseSuggestion, isNoWeightExercise, isTimedCardioExercise, formatSetDuration } from '../types';
import { getWorkoutSessions, deleteWorkoutSession, getProgressionSuggestions, saveProgressionSuggestions } from '../utils/storage';
import { generateProgressionSuggestions } from '../utils/progressionEngine';
import { ProgressionModal } from './ProgressionModal';

interface HistoryLogProps {
  plan: WorkoutPlan;
  onPlanUpdated?: (updatedPlan: WorkoutPlan) => void;
  onOpenVideo: (exercise: Exercise) => void;
  onDataChanged: () => void;
}

export const HistoryLog: React.FC<HistoryLogProps> = ({
  plan,
  onPlanUpdated,
  onOpenVideo,
  onDataChanged,
}) => {
  const sessions = getWorkoutSessions();
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(
    sessions[0]?.id || null
  );

  const [showProgressionModal, setShowProgressionModal] = useState(false);
  const [modalSuggestions, setModalSuggestions] = useState<ExerciseSuggestion[]>([]);
  const [modalSessionStats, setModalSessionStats] = useState<{
    dayName: string;
    durationFormatted: string;
    volume: number;
    completedCount: number;
    totalCount: number;
  } | null>(null);

  const handleOpenSessionProgressions = (session: WorkoutSession) => {
    // Generate fresh progressive suggestions for this session
    const suggestions = generateProgressionSuggestions(session, plan);
    saveProgressionSuggestions(suggestions);
    setModalSuggestions(suggestions);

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

  return (
    <div className="space-y-5 pb-12 text-slate-900">
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2 tracking-tight">
            <History className="w-5 h-5 text-indigo-600" /> Workout History Log
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Review your past gym sessions, set logs, total volume, and stated exercise completion notes.
          </p>
        </div>
        <div className="text-xs text-slate-700 font-bold bg-slate-50 px-3 py-1.5 rounded border border-slate-200 self-start sm:self-auto">
          {sessions.length} Recorded Sessions
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center shadow-sm">
          <Calendar className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-800">No Workout History Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            You haven't completed any workout sessions yet. Launch a session in the Workout tab to start logging your progress.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const isExpanded = expandedSessionId === session.id;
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
              <div
                key={session.id}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm transition-all"
              >
                {/* Session Header Card */}
                <div
                  onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
                  className="p-4 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer hover:bg-slate-100/60 transition-colors"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-slate-900">{session.dayName}</h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {completedCount}/{totalEx} Completed
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-3">
                      <span>{dateFormatted}</span>
                    </div>
                  </div>

                  {/* Stats Pill & Controls */}
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-3 text-xs font-mono">
                      <span className="flex items-center gap-1 text-slate-600">
                        <Clock className="w-3.5 h-3.5 text-indigo-600" /> {formatDuration(session.durationSeconds)}
                      </span>
                      <span className="flex items-center gap-1 text-slate-600">
                        <Flame className="w-3.5 h-3.5 text-amber-500" /> {totalVol.toLocaleString()} kg
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSession(session.id);
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 hover:bg-slate-200/50 rounded transition-colors"
                        title="Delete Session Log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <div className="p-1 text-slate-400">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expanded Session Details */}
                {isExpanded && (
                  <div className="p-4 border-t border-slate-100 space-y-3 bg-white">
                    {/* Progression Action Banner */}
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gradient-to-r from-indigo-50/80 to-purple-50/80 rounded-lg border border-indigo-200">
                      <div>
                        <div className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> Progressive Strength & Stamina Plan
                        </div>
                        <p className="text-[11px] text-indigo-700 mt-0.5">
                          Review targeted exercises to build strength and stamina, accept & replace routine activities, or decline.
                        </p>
                      </div>
                      <button
                        onClick={() => handleOpenSessionProgressions(session)}
                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5"
                      >
                        <Zap className="w-3.5 h-3.5 text-amber-300" /> Progressions & Videos
                      </button>
                    </div>

                    <div className="space-y-3">
                      {session.exerciseLogs.map((log) => {
                        // Find matching exercise for video trigger
                        const exDef = plan.days
                          .flatMap((d) => d.exercises)
                          .find((e) => e.id === log.exerciseId) || {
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

                        return (
                          <div
                            key={log.exerciseId}
                            className="p-3 bg-slate-50/70 border border-slate-200 rounded space-y-2.5"
                          >
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">{log.exerciseName}</h4>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white text-slate-600 border border-slate-200">
                                  {log.category}
                                </span>
                              </div>

                              {/* Status Badge */}
                              <div className="flex items-center gap-2">
                                {log.status === 'completed' && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" /> Fully Done
                                  </span>
                                )}
                                {log.status === 'modified' && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3" /> Partial / Modified
                                  </span>
                                )}
                                {log.status === 'skipped' && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 flex items-center gap-1">
                                    <XCircle className="w-3 h-3" /> Skipped
                                  </span>
                                )}

                                <button
                                  onClick={() => onOpenVideo(exDef)}
                                  className="p-1 text-red-600 hover:text-red-700"
                                  title="Watch Video"
                                >
                                  <Youtube className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* MANDATORY STATED NOTE DISPLAY */}
                            {log.modifiedNotes && (
                              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900">
                                <strong className="font-bold text-amber-950">User Logged Note:</strong> "{log.modifiedNotes}"
                              </div>
                            )}

                            {/* Sets Table */}
                            {log.status !== 'skipped' && log.sets.length > 0 && (() => {
                              const hideWeight = isNoWeightExercise(log.exerciseName);
                              const isTimed = isTimedCardioExercise(log.exerciseName);
                              return (
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-xs font-mono text-slate-700">
                                    <thead>
                                      <tr className="text-[10px] text-slate-400 uppercase tracking-wider border-b border-slate-200">
                                        <th className="pb-1">Set</th>
                                        {!hideWeight && <th className="pb-1">Weight</th>}
                                        <th className="pb-1">{isTimed ? 'Time (Min:Sec)' : 'Reps / Distance'}</th>
                                        {!hideWeight && <th className="pb-1">Volume</th>}
                                        <th className="pb-1">Status</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                      {log.sets.map((s, idx) => (
                                        <tr key={idx}>
                                          <td className="py-1.5 font-bold text-slate-500">Set {s.setNumber}</td>
                                          {!hideWeight && <td className="py-1.5">{s.actualWeight} {exDef.weightUnit || 'kg'}</td>}
                                          <td className="py-1.5">
                                            {isTimed
                                              ? formatSetDuration(s.actualMinutes, s.actualSeconds)
                                              : `${s.actualReps} ${hideWeight ? '' : 'reps'}`}
                                          </td>
                                          {!hideWeight && (
                                            <td className="py-1.5 font-bold text-slate-900">
                                              {(s.completed ? s.actualWeight * s.actualReps : 0).toLocaleString()} {exDef.weightUnit || 'kg'}
                                            </td>
                                          )}
                                          <td className="py-1.5">
                                            {s.completed ? (
                                              <span className="text-emerald-600 font-bold">✓ Done</span>
                                            ) : (
                                              <span className="text-slate-400">Missed</span>
                                            )}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              );
                            })()}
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
        plan={plan}
        onPlanUpdated={(updated) => {
          if (onPlanUpdated) {
            onPlanUpdated(updated);
          }
          setModalSuggestions(getProgressionSuggestions());
          onDataChanged();
        }}
        onOpenVideo={onOpenVideo}
        sessionStats={modalSessionStats || undefined}
      />
    </div>
  );
};
