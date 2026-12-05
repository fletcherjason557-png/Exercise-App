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
  Check,
  ChevronRight,
} from 'lucide-react';
import { ExerciseSuggestion, WorkoutPlan, Exercise } from '../types';
import {
  acceptProgressionSuggestion as acceptStorage,
  declineProgressionSuggestion as declineStorage,
  undoProgressionSuggestion as undoStorage,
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

  React.useEffect(() => {
    setSuggestions(initialSuggestions);
  }, [initialSuggestions]);

  if (!isOpen) return null;

  const filtered = suggestions.filter((s) => (activeFilter === 'all' ? true : s.type === activeFilter));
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
      setSuccessToast(
        `Replaced "${replacedName}" with "${updatedSug.newExercise.name}" in ${targetDay?.name || 'routine'}.`
      );
      setTimeout(() => setSuccessToast(null), 4000);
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
      setSuccessToast(`Restored previous exercise in ${sug.targetDayName}.`);
      setTimeout(() => setSuccessToast(null), 3000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-3 sm:p-4">
      <div
        id="progression-modal-container"
        className="surface-modal rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto flex flex-col text-[#111318]"
      >
        {/* Matte Obsidian Header */}
        <div className="p-6 bg-[#111318] text-white relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Progressive Overload Engine
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold mt-1 tracking-tight">
            Strength &amp; Stamina Recommendations
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
            Tailored exercise upgrades matched to your routine and equipment. Accept to swap directly into your plan, or keep your current lineup.
          </p>

          {sessionStats && (
            <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block">Routine</span>
                <span className="font-bold text-white truncate block mt-0.5">{sessionStats.dayName}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block">Duration</span>
                <span className="font-mono font-bold text-white block mt-0.5 tabular-nums">
                  {sessionStats.durationFormatted}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block">Volume</span>
                <span className="font-mono font-bold text-white block mt-0.5 tabular-nums">
                  {sessionStats.volume.toLocaleString()} kg
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block">Completed</span>
                <span className="font-mono font-bold text-emerald-400 block mt-0.5 tabular-nums">
                  {sessionStats.completedCount} / {sessionStats.totalCount}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Success Toast */}
        {successToast && (
          <div className="mx-6 mt-4 px-4 py-3 bg-emerald-50 border border-emerald-200/80 rounded-xl text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successToast}</span>
            </div>
            <button
              onClick={() => setSuccessToast(null)}
              className="text-emerald-700 hover:text-emerald-950 text-[11px] font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Filter Bar */}
        <div className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/[0.07] bg-[#fafaf8]">
          <div className="flex items-center bg-[#f1f1ed] p-0.5 rounded-lg border border-slate-900/[0.06]">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeFilter === 'all'
                  ? 'bg-white text-[#111318] shadow-xs'
                  : 'text-slate-600 hover:text-[#111318]'
              }`}
            >
              All ({suggestions.length})
            </button>
            <button
              onClick={() => setActiveFilter('strength')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                activeFilter === 'strength'
                  ? 'bg-white text-[#111318] shadow-xs'
                  : 'text-slate-600 hover:text-[#111318]'
              }`}
            >
              <Dumbbell className="w-3.5 h-3.5" /> Strength ({strengthCount})
            </button>
            <button
              onClick={() => setActiveFilter('stamina')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                activeFilter === 'stamina'
                  ? 'bg-white text-[#111318] shadow-xs'
                  : 'text-slate-600 hover:text-[#111318]'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-amber-600" /> Stamina ({staminaCount})
            </button>
          </div>

          <div className="text-xs font-medium text-slate-500 tabular-nums">
            Applied:{' '}
            <strong className="font-mono text-[#111318]">
              {acceptedCount}/{suggestions.length}
            </strong>
          </div>
        </div>

        {/* Suggestions List */}
        <div className="p-6 space-y-4 flex-1 bg-white">
          {filtered.length === 0 ? (
            <div className="text-center py-12 bg-[#f6f6f3] rounded-xl p-6">
              <Sparkles className="w-7 h-7 text-slate-300 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-[#111318]">No suggestions in this category</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Switch filters above to view other recommendations.
              </p>
            </div>
          ) : (
            filtered.map((sug) => {
              const isStrength = sug.type === 'strength';
              const isAccepted = sug.status === 'accepted';
              const isDeclined = sug.status === 'declined';

              const targetDay = plan.days.find((d) => d.id === sug.targetDayId) || plan.days[0];
              const availableExercisesToReplace = targetDay?.exercises || [];
              const currentReplaceId = selectedReplacements[sug.id] || sug.replacesExerciseId;

              return (
                <div
                  key={sug.id}
                  className={`rounded-2xl border p-5 space-y-4 transition-all ${
                    isAccepted
                      ? 'bg-emerald-50/40 border-emerald-300/80'
                      : isDeclined
                      ? 'bg-[#fafaf8] border-slate-900/[0.06] opacity-60'
                      : 'bg-white border-slate-900/[0.09] shadow-xs'
                  }`}
                >
                  {/* Top Metadata Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                          isStrength ? 'bg-[#f1f1ed] text-[#111318]' : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {isStrength ? <Dumbbell className="w-3 h-3" /> : <Zap className="w-3 h-3" />}
                        {isStrength ? 'Strength' : 'Stamina'}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#f1f1ed] text-slate-600">
                        {sug.newExercise.category}
                      </span>
                      {sug.newExercise.equipmentSetup && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-900/[0.08]">
                          {sug.newExercise.equipmentSetup}
                        </span>
                      )}
                      <span className="text-xs text-slate-400">
                        &middot; <strong className="text-slate-700 font-semibold">{sug.targetDayName}</strong>
                      </span>
                    </div>

                    {isAccepted && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                        <Check className="w-3.5 h-3.5" /> Applied to Plan
                      </span>
                    )}
                    {isDeclined && <span className="text-xs font-semibold text-slate-400">Declined</span>}
                  </div>

                  {/* Title & Rationale */}
                  <div>
                    <h3 className="text-base font-bold text-[#111318] tracking-tight">{sug.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">{sug.rationale}</p>
                  </div>

                  {/* Streamlined Comparison Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-center p-4 bg-[#f6f6f3] rounded-xl">
                    <div className="lg:col-span-5 space-y-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                        Replace Existing Exercise
                      </label>
                      <select
                        disabled={isAccepted}
                        value={currentReplaceId}
                        onChange={(e) =>
                          setSelectedReplacements((prev) => ({
                            ...prev,
                            [sug.id]: e.target.value,
                          }))
                        }
                        className="w-full input-pro px-2.5 py-2 text-xs font-semibold disabled:opacity-70"
                      >
                        {availableExercisesToReplace.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.name} ({ex.targetSets} × {ex.targetReps})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="hidden lg:flex lg:col-span-1 justify-center text-slate-400">
                      <ArrowRight className="w-4 h-4" />
                    </div>

                    <div className="lg:col-span-5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                          Upgraded Movement
                        </span>
                        <button
                          id={`watch-video-btn-${sug.id}`}
                          onClick={() => onOpenVideo(sug.newExercise)}
                          className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1"
                        >
                          <Youtube className="w-3.5 h-3.5" /> Form Video
                        </button>
                      </div>
                      <div className="text-sm font-bold text-[#111318]">{sug.newExercise.name}</div>
                      <div className="flex items-center gap-3 text-xs font-mono text-slate-600 tabular-nums">
                        <span>
                          {sug.newExercise.targetSets} × {sug.newExercise.targetReps}
                        </span>
                        <span className="text-slate-300">&bull;</span>
                        <span>
                          {sug.newExercise.targetWeight && sug.newExercise.targetWeight > 0
                            ? `${sug.newExercise.targetWeight} ${sug.newExercise.weightUnit}`
                            : 'Bodyweight / Cardio'}
                        </span>
                        <span className="text-slate-300">&bull;</span>
                        <span>{sug.newExercise.restSeconds || 60}s rest</span>
                      </div>
                    </div>
                  </div>

                  {/* Technique Note */}
                  {sug.newExercise.notes && (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      <strong className="text-slate-700 font-semibold">Cues: </strong>
                      {sug.newExercise.notes}
                    </p>
                  )}

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-900/[0.06] flex flex-wrap items-center justify-end gap-2">
                    {!isAccepted && !isDeclined && (
                      <>
                        <button
                          id={`decline-btn-${sug.id}`}
                          onClick={() => handleDecline(sug)}
                          className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl border border-slate-900/[0.1] transition-colors"
                        >
                          Decline
                        </button>
                        <button
                          id={`accept-btn-${sug.id}`}
                          onClick={() => handleAccept(sug)}
                          className="px-4 py-2 bg-[#111318] hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" /> Apply to Plan
                        </button>
                      </>
                    )}

                    {(isAccepted || isDeclined) && (
                      <button
                        onClick={() => handleUndo(sug)}
                        className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl border border-slate-900/[0.1] transition-colors flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> {isAccepted ? 'Undo Swap' : 'Restore'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-900/[0.07] bg-[#fafaf8] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            {acceptedCount > 0
              ? `${acceptedCount} upgrade${acceptedCount > 1 ? 's' : ''} applied to your active plan.`
              : 'Review each suggestion individually or close to continue.'}
          </div>
          <button
            id="finish-review-suggestions-btn"
            onClick={onClose}
            className="px-5 py-2 bg-[#111318] hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
          >
            Done <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
