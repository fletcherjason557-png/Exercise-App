import React, { useState } from 'react';
import { 
  Sparkles, 
  Dumbbell, 
  Zap, 
  CheckCircle2, 
  X, 
  Youtube, 
  ArrowRight, 
  RotateCcw, 
  ExternalLink,
  Info,
  Clock,
  Flame,
  Check,
  ChevronRight
} from 'lucide-react';
import { ExerciseSuggestion, WorkoutPlan, Exercise, ProgressionType } from '../types';
import { getYouTubeThumbnailUrl } from '../utils/youtube';
import { 
  acceptProgressionSuggestion as acceptStorage, 
  declineProgressionSuggestion as declineStorage, 
  undoProgressionSuggestion as undoStorage 
} from '../utils/storage';

interface ProgressionModalProps {
  isOpen: boolean;
  onClose: () => void;
  suggestions: ExerciseSuggestion[];
  plan: WorkoutPlan;
  onPlanUpdated: (updatedPlan: WorkoutPlan) => void;
  onOpenVideo: (exercise: Exercise) => void;
  sessionStats?: {
    dayName: string;
    durationFormatted: string;
    volume: number;
    completedCount: number;
    totalCount: number;
  };
}

export const ProgressionModal: React.FC<ProgressionModalProps> = ({
  isOpen,
  onClose,
  suggestions: initialSuggestions,
  plan,
  onPlanUpdated,
  onOpenVideo,
  sessionStats,
}) => {
  const [suggestions, setSuggestions] = useState<ExerciseSuggestion[]>(initialSuggestions);
  const [activeFilter, setActiveFilter] = useState<'all' | 'strength' | 'stamina'>('all');
  const [selectedReplacements, setSelectedReplacements] = useState<Record<string, string>>({});
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Sync state if initialSuggestions change
  React.useEffect(() => {
    setSuggestions(initialSuggestions);
  }, [initialSuggestions]);

  if (!isOpen) return null;

  // Filter suggestions
  const filtered = suggestions.filter((s) => {
    if (activeFilter === 'all') return true;
    return s.type === activeFilter;
  });

  const strengthCount = suggestions.filter((s) => s.type === 'strength').length;
  const staminaCount = suggestions.filter((s) => s.type === 'stamina').length;
  const acceptedCount = suggestions.filter((s) => s.status === 'accepted').length;

  const handleAccept = (sug: ExerciseSuggestion) => {
    const customTargetId = selectedReplacements[sug.id] || sug.replacesExerciseId;
    const { updatedPlan, suggestion: updatedSug } = acceptStorage(sug.id, customTargetId);

    if (updatedSug) {
      setSuggestions((prev) => prev.map((s) => (s.id === updatedSug.id ? updatedSug : s)));
      onPlanUpdated(updatedPlan);

      const targetDay = updatedPlan.days.find((d) => d.id === updatedSug.targetDayId);
      const replacedName = updatedSug.replacesExerciseName || 'previous exercise';
      setSuccessToast(`Accepted! Replaced "${replacedName}" with "${updatedSug.newExercise.name}" in ${targetDay?.name || 'routine'}.`);

      setTimeout(() => {
        setSuccessToast(null);
      }, 4000);
    }
  };

  const handleDecline = (sug: ExerciseSuggestion) => {
    const { suggestion: updatedSug } = declineStorage(sug.id);
    if (updatedSug) {
      setSuggestions((prev) => prev.map((s) => (s.id === updatedSug.id ? updatedSug : s)));
    }
  };

  const handleUndo = (sug: ExerciseSuggestion) => {
    const { updatedPlan, suggestion: updatedSug } = undoStorage(sug.id);
    if (updatedSug) {
      setSuggestions((prev) => prev.map((s) => (s.id === updatedSug.id ? updatedSug : s)));
      onPlanUpdated(updatedPlan);
      setSuccessToast(`Restored previous routine exercise in ${sug.targetDayName}.`);
      setTimeout(() => {
        setSuccessToast(null);
      }, 3000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
      <div 
        id="progression-modal-container"
        className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col text-slate-900"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded bg-white/10 hover:bg-white/20 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold uppercase tracking-widest border border-emerald-500/30">
              <Sparkles className="w-3.5 h-3.5" /> Post-Session Progressive Overload
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black mt-2 tracking-tight">
            Progressive Strength & Stamina Recommendations
          </h2>

          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            The progression engine analyzed your workout session. Below are tailored exercise recommendations to build progressive muscular strength and cardiovascular stamina for your next session.
          </p>

          {/* Session Stats Banner if available */}
          {sessionStats && (
            <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="bg-white/10 rounded p-2 backdrop-blur-sm">
                <span className="text-[10px] text-slate-300 uppercase tracking-wider block font-semibold">Routine</span>
                <span className="font-bold text-white truncate block">{sessionStats.dayName}</span>
              </div>
              <div className="bg-white/10 rounded p-2 backdrop-blur-sm">
                <span className="text-[10px] text-slate-300 uppercase tracking-wider block font-semibold">Session Time</span>
                <span className="font-bold font-mono text-white block">{sessionStats.durationFormatted}</span>
              </div>
              <div className="bg-white/10 rounded p-2 backdrop-blur-sm">
                <span className="text-[10px] text-slate-300 uppercase tracking-wider block font-semibold">Total Volume</span>
                <span className="font-bold font-mono text-white block">{sessionStats.volume.toLocaleString()} kg</span>
              </div>
              <div className="bg-white/10 rounded p-2 backdrop-blur-sm">
                <span className="text-[10px] text-slate-300 uppercase tracking-wider block font-semibold">Exercises Completed</span>
                <span className="font-bold text-emerald-400 block">{sessionStats.completedCount} / {sessionStats.totalCount}</span>
              </div>
            </div>
          )}
        </div>

        {/* Success Toast */}
        {successToast && (
          <div className="mx-6 mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-semibold flex items-center justify-between gap-2 animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successToast}</span>
            </div>
            <button
              onClick={() => setSuccessToast(null)}
              className="text-emerald-700 hover:text-emerald-900 text-[10px] font-bold uppercase"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Filter Bar */}
        <div className="px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeFilter === 'all'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              All Suggestions ({suggestions.length})
            </button>

            <button
              onClick={() => setActiveFilter('strength')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeFilter === 'strength'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Dumbbell className="w-3.5 h-3.5 text-indigo-500" />
              Strength ({strengthCount})
            </button>

            <button
              onClick={() => setActiveFilter('stamina')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeFilter === 'stamina'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              Stamina ({staminaCount})
            </button>
          </div>

          <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
            <span>Accepted in Plan:</span>
            <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              {acceptedCount} of {suggestions.length}
            </span>
          </div>
        </div>

        {/* Suggestions List */}
        <div className="p-6 space-y-4 flex-1">
          {filtered.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-xl border border-slate-200 p-6">
              <Sparkles className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-800">No suggestions in this category</h4>
              <p className="text-xs text-slate-500 mt-0.5">Switch filters above to view other progressive exercise recommendations.</p>
            </div>
          ) : (
            filtered.map((sug, index) => {
              const isStrength = sug.type === 'strength';
              const isAccepted = sug.status === 'accepted';
              const isDeclined = sug.status === 'declined';

              // Find target day in plan to list exercises user can replace
              const targetDay = plan.days.find((d) => d.id === sug.targetDayId) || plan.days[0];
              const availableExercisesToReplace = targetDay?.exercises || [];
              const currentReplaceId = selectedReplacements[sug.id] || sug.replacesExerciseId;
              const currentReplacedExercise = availableExercisesToReplace.find((e) => e.id === currentReplaceId) || {
                name: sug.replacesExerciseName,
              };

              return (
                <div
                  key={sug.id}
                  className={`rounded-xl border transition-all p-5 ${
                    isAccepted
                      ? 'bg-emerald-50/50 border-emerald-300 shadow-sm'
                      : isDeclined
                      ? 'bg-slate-50/70 border-slate-200 opacity-60'
                      : isStrength
                      ? 'bg-white border-indigo-200 hover:border-indigo-300 shadow-sm'
                      : 'bg-white border-amber-200 hover:border-amber-300 shadow-sm'
                  }`}
                >
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                          isStrength
                            ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {isStrength ? <Dumbbell className="w-3 h-3" /> : <Zap className="w-3 h-3" />}
                        {isStrength ? 'Strength Progression' : 'Stamina & Capacity'}
                      </span>

                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        {sug.newExercise.category}
                      </span>

                      <span className="text-[10px] font-semibold text-slate-500">
                        For Routine: <strong className="text-slate-800">{sug.targetDayName}</strong>
                      </span>
                    </div>

                    {/* Status Badge */}
                    <div>
                      {isAccepted && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-300">
                          <Check className="w-3.5 h-3.5" /> Replaced in Plan
                        </span>
                      )}
                      {isDeclined && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[11px] font-semibold">
                          Declined
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Suggestion Title & Rationale */}
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-900">{sug.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{sug.rationale}</p>
                  </div>

                  {/* Replacement & Exercise Comparison Grid */}
                  <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 bg-slate-50/80 rounded-lg p-3.5 border border-slate-200">
                    {/* Left: Previous Activity being replaced */}
                    <div className="lg:col-span-5 space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                        <span>Current Activity in Routine</span>
                        <span className="text-red-500 font-semibold text-[9px] uppercase">To Replace</span>
                      </div>

                      <div className="bg-white p-3 rounded border border-slate-200">
                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                          Select Routine Exercise to Replace:
                        </label>
                        <select
                          disabled={isAccepted}
                          value={currentReplaceId}
                          onChange={(e) => {
                            setSelectedReplacements((prev) => ({
                              ...prev,
                              [sug.id]: e.target.value,
                            }));
                          }}
                          className="w-full text-xs font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-600 disabled:opacity-75"
                        >
                          {availableExercisesToReplace.map((ex) => (
                            <option key={ex.id} value={ex.id}>
                              {ex.name} ({ex.targetSets} sets × {ex.targetReps})
                            </option>
                          ))}
                        </select>

                        <p className="text-[10px] text-slate-400 mt-1.5">
                          Accepting will replace this activity in your upcoming workout routines.
                        </p>
                      </div>
                    </div>

                    {/* Middle arrow */}
                    <div className="hidden lg:flex lg:col-span-1 items-center justify-center text-slate-400">
                      <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-xs">
                        <ArrowRight className="w-4 h-4 text-indigo-600" />
                      </div>
                    </div>

                    {/* Right: New Progressive Activity */}
                    <div className="lg:col-span-6 space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 flex items-center justify-between">
                        <span className="flex items-center gap-1 font-bold">
                          <Sparkles className="w-3 h-3" /> New Progressive Activity
                        </span>
                        <span className="text-emerald-700 font-bold text-[9px] uppercase bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                          Recommended
                        </span>
                      </div>

                      <div className="bg-white p-3 rounded border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900">{sug.newExercise.name}</span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {sug.newExercise.equipmentSetup && (
                              <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                                {sug.newExercise.equipmentSetup}
                              </span>
                            )}
                            <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                              {sug.newExercise.category}
                            </span>
                          </div>
                        </div>

                        {/* Prescribed Sets, Reps, Load, Rest */}
                        <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-slate-100">
                          <div className="bg-slate-50 p-1.5 rounded">
                            <span className="text-[9px] text-slate-400 block font-semibold">Sets & Reps</span>
                            <span className="text-xs font-bold text-slate-800 font-mono">
                              {sug.newExercise.targetSets} × {sug.newExercise.targetReps}
                            </span>
                          </div>
                          <div className="bg-slate-50 p-1.5 rounded">
                            <span className="text-[9px] text-slate-400 block font-semibold">Suggested Load</span>
                            <span className="text-xs font-bold text-slate-800 font-mono">
                              {sug.newExercise.targetWeight && sug.newExercise.targetWeight > 0
                                ? `${sug.newExercise.targetWeight} ${sug.newExercise.weightUnit}`
                                : 'Bodyweight / Cardio'}
                            </span>
                          </div>
                          <div className="bg-slate-50 p-1.5 rounded">
                            <span className="text-[9px] text-slate-400 block font-semibold">Rest</span>
                            <span className="text-xs font-bold text-slate-800 font-mono">
                              {sug.newExercise.restSeconds || 60}s
                            </span>
                          </div>
                        </div>

                        {/* Instructional Form Video Card */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded bg-red-50 text-red-600 flex items-center justify-center border border-red-200 shrink-0">
                              <Youtube className="w-4 h-4 fill-current" />
                            </div>
                            <div className="text-[11px] font-medium text-slate-700">
                              Instructional Video Included
                            </div>
                          </div>

                          <button
                            id={`watch-video-btn-${sug.id}`}
                            onClick={() => onOpenVideo(sug.newExercise)}
                            className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-[11px] font-bold flex items-center gap-1.5 transition-colors shadow-xs"
                          >
                            <Youtube className="w-3.5 h-3.5 fill-current" /> Watch Video
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Form Cues & Notes */}
                  {sug.newExercise.notes && (
                    <div className="mt-3 p-2.5 bg-indigo-50/40 rounded border border-indigo-100 text-[11px] text-indigo-900 leading-relaxed flex items-start gap-2">
                      <Info className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-semibold text-indigo-950">Technique & Form Cues: </strong>
                        {sug.newExercise.notes}
                      </div>
                    </div>
                  )}

                  {/* Decision Action Buttons */}
                  <div className="mt-4 pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-slate-500">
                      {isAccepted ? (
                        <span className="text-emerald-700 font-semibold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Exercise replaced into {sug.targetDayName} routine.
                        </span>
                      ) : isDeclined ? (
                        <span className="text-slate-500 italic">This recommendation was declined.</span>
                      ) : (
                        <span>Choose to replace previous activity or decline:</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {!isAccepted && !isDeclined && (
                        <>
                          <button
                            id={`decline-btn-${sug.id}`}
                            onClick={() => handleDecline(sug)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded border border-slate-200 transition-colors flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" /> Decline
                          </button>

                          <button
                            id={`accept-btn-${sug.id}`}
                            onClick={() => handleAccept(sug)}
                            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded shadow-xs transition-colors flex items-center gap-1.5"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" /> Accept & Replace Activity
                          </button>
                        </>
                      )}

                      {isAccepted && (
                        <button
                          onClick={() => handleUndo(sug)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded border border-slate-200 transition-colors flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Undo Replacement
                        </button>
                      )}

                      {isDeclined && (
                        <button
                          onClick={() => handleUndo(sug)}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded border border-indigo-200 transition-colors flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Restore Recommendation
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            {acceptedCount > 0 ? (
              <span className="font-semibold text-emerald-700">
                &bull; {acceptedCount} progressive exercise{acceptedCount > 1 ? 's' : ''} added to your plan.
              </span>
            ) : (
              <span>You can accept or decline suggestions individually.</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              id="finish-review-suggestions-btn"
              onClick={onClose}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded shadow-sm transition-colors flex items-center gap-1.5"
            >
              Continue to Dashboard <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
