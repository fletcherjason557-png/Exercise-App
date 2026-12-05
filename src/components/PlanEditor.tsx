import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  Save,
  Youtube,
  FileSpreadsheet,
  ExternalLink,
  Sparkles,
  MoveUp,
  MoveDown,
  X,
  Dumbbell,
  Home,
} from 'lucide-react';
import {
  WorkoutPlan,
  WorkoutDay,
  Exercise,
  MuscleCategory,
  WeightUnit,
  ExerciseSuggestion,
  WorkoutSession,
  PlanEnvironment,
} from '../types';
import { GYMPROLUXE_RESISTANCE_GUIDE } from '../data/defaultPlans';
import { extractYouTubeId, getYouTubeWatchUrl } from '../utils/youtube';
import {
  parseCSVToPlan,
  saveWorkoutPlan,
  getProgressionSuggestions,
  saveProgressionSuggestions,
} from '../utils/storage';
import { generateProgressionSuggestions } from '../utils/progressionEngine';
import { ProgressionModal } from './ProgressionModal';

interface PlanEditorProps {
  plan: WorkoutPlan;
  activeEnv: PlanEnvironment;
  onSwitchEnv: (env: PlanEnvironment) => void;
  onPlanUpdated: (updatedPlan: WorkoutPlan) => void;
  onOpenVideo: (exercise: Exercise) => void;
}

const HOME_SETUP_PRESETS = [
  'Bar + Belt Tubes',
  'HIIT Bands + Bar',
  'Door Anchor + HIIT Bands + Handles',
  'Belt + Handles',
  'Door Anchor + Leg Straps + HIIT Band',
];

export const PlanEditor: React.FC<PlanEditorProps> = ({
  plan,
  activeEnv,
  onSwitchEnv,
  onPlanUpdated,
  onOpenVideo,
}) => {
  const [activeTab, setActiveTab] = useState<'editor' | 'csv'>('editor');
  const [editingDayId, setEditingDayId] = useState<string>(plan.days[0]?.id || '');
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [isNewExercise, setIsNewExercise] = useState(false);

  const isHome = activeEnv === 'home';

  useEffect(() => {
    const exists = plan.days.some((d) => d.id === editingDayId);
    if (!exists && plan.days[0]) {
      setEditingDayId(plan.days[0].id);
    }
  }, [plan, editingDayId]);

  const [showProgressionModal, setShowProgressionModal] = useState(false);
  const [progressionSuggestions, setProgressionSuggestions] = useState<ExerciseSuggestion[]>(() =>
    getProgressionSuggestions()
  );

  // Day Modal State
  const [showDayModal, setShowDayModal] = useState(false);
  const [dayNameInput, setDayNameInput] = useState('');
  const [dayDescInput, setDayDescInput] = useState('');
  const [editingDayObj, setEditingDayObj] = useState<WorkoutDay | null>(null);

  // CSV Import State
  const [csvText, setCsvText] = useState('');
  const [csvPlanTitle, setCsvPlanTitle] = useState(isHome ? 'My Custom Home Band Plan' : 'My Custom Gym Plan');

  const currentDay = plan.days.find((d) => d.id === editingDayId) || plan.days[0];

  const handleOpenNewExercise = () => {
    setEditingExercise({
      id: `ex-${Date.now()}`,
      name: '',
      category: 'Chest',
      targetSets: 3,
      targetReps: '10 - 12',
      targetWeight: isHome ? 20 : 0,
      weightUnit: 'kg',
      youtubeUrl: '',
      youtubeVideoId: '',
      notes: '',
      restSeconds: 60,
      equipmentSetup: isHome ? 'Bar + Belt Tubes' : undefined,
    });
    setIsNewExercise(true);
  };

  const handleOpenEditExercise = (ex: Exercise) => {
    setEditingExercise({ ...ex });
    setIsNewExercise(false);
  };

  const handleSaveExercise = () => {
    if (!editingExercise || !editingExercise.name.trim()) return;

    const videoId = extractYouTubeId(editingExercise.youtubeUrl);
    const updatedEx: Exercise = {
      ...editingExercise,
      youtubeVideoId: videoId,
    };

    const updatedDays = plan.days.map((day) => {
      if (day.id === editingDayId) {
        let newExercises = [...day.exercises];
        if (isNewExercise) {
          newExercises.push(updatedEx);
        } else {
          newExercises = newExercises.map((e) => (e.id === updatedEx.id ? updatedEx : e));
        }
        return { ...day, exercises: newExercises };
      }
      return day;
    });

    const updatedPlan: WorkoutPlan = { ...plan, days: updatedDays };
    saveWorkoutPlan(updatedPlan, activeEnv);
    onPlanUpdated(updatedPlan);
    setEditingExercise(null);
  };

  const handleDeleteExercise = (exId: string) => {
    if (!confirm('Are you sure you want to delete this exercise from the plan?')) return;

    const updatedDays = plan.days.map((day) =>
      day.id === editingDayId
        ? { ...day, exercises: day.exercises.filter((e) => e.id !== exId) }
        : day
    );

    const updatedPlan: WorkoutPlan = { ...plan, days: updatedDays };
    saveWorkoutPlan(updatedPlan, activeEnv);
    onPlanUpdated(updatedPlan);
  };

  const handleMoveExercise = (exIdx: number, direction: 'up' | 'down') => {
    if (!currentDay) return;
    const exercises = [...currentDay.exercises];
    const targetIdx = direction === 'up' ? exIdx - 1 : exIdx + 1;
    if (targetIdx < 0 || targetIdx >= exercises.length) return;

    const temp = exercises[exIdx];
    exercises[exIdx] = exercises[targetIdx];
    exercises[targetIdx] = temp;

    const updatedDays = plan.days.map((day) => (day.id === editingDayId ? { ...day, exercises } : day));
    const updatedPlan = { ...plan, days: updatedDays };
    saveWorkoutPlan(updatedPlan, activeEnv);
    onPlanUpdated(updatedPlan);
  };

  const handleOpenAddDay = () => {
    setEditingDayObj(null);
    setDayNameInput('');
    setDayDescInput('');
    setShowDayModal(true);
  };

  const handleOpenEditDay = (day: WorkoutDay) => {
    setEditingDayObj(day);
    setDayNameInput(day.name);
    setDayDescInput(day.description || '');
    setShowDayModal(true);
  };

  const handleSaveDay = () => {
    if (!dayNameInput.trim()) return;

    let updatedDays = [...plan.days];
    if (editingDayObj) {
      updatedDays = updatedDays.map((d) =>
        d.id === editingDayObj.id ? { ...d, name: dayNameInput, description: dayDescInput } : d
      );
    } else {
      const newDay: WorkoutDay = {
        id: `day-${Date.now()}`,
        name: dayNameInput,
        description: dayDescInput,
        exercises: [],
      };
      updatedDays.push(newDay);
      setEditingDayId(newDay.id);
    }

    const updatedPlan = { ...plan, days: updatedDays };
    saveWorkoutPlan(updatedPlan, activeEnv);
    onPlanUpdated(updatedPlan);
    setShowDayModal(false);
  };

  const handleDeleteDay = (dayIdToDelete: string) => {
    if (plan.days.length <= 1) {
      alert('Your workout plan must contain at least one day.');
      return;
    }
    if (!confirm('Delete this entire workout day routine and its exercises?')) return;

    const updatedDays = plan.days.filter((d) => d.id !== dayIdToDelete);
    const updatedPlan = { ...plan, days: updatedDays };
    saveWorkoutPlan(updatedPlan, activeEnv);
    onPlanUpdated(updatedPlan);
    setEditingDayId(updatedDays[0].id);
  };

  const handleImportCSV = () => {
    if (!csvText.trim()) return;
    const importedPlan = parseCSVToPlan(csvText, csvPlanTitle, activeEnv);
    if (importedPlan) {
      saveWorkoutPlan(importedPlan, activeEnv);
      onPlanUpdated(importedPlan);
      setEditingDayId(importedPlan.days[0]?.id || '');
      setActiveTab('editor');
      alert(`${isHome ? 'Home (Gymproluxe)' : 'Gym'} workout plan imported successfully from CSV!`);
    } else {
      alert('Could not parse CSV data. Please check formatting.');
    }
  };

  const handleOpenProgressions = (dayIdToUse?: string) => {
    const targetDay = plan.days.find((d) => d.id === (dayIdToUse || editingDayId)) || plan.days[0];
    const pseudoSession: WorkoutSession = {
      id: `plan-prog-${Date.now()}`,
      planId: plan.id,
      planTitle: plan.title,
      environment: plan.environment || activeEnv,
      dayId: targetDay.id,
      dayName: targetDay.name,
      startTime: new Date().toISOString(),
      durationSeconds: 3600,
      exerciseLogs: targetDay.exercises.map((e) => ({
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
    setShowProgressionModal(true);
  };

  return (
    <div className="space-y-6 pb-12 text-[#111318]">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className={`text-[11px] font-bold uppercase tracking-[0.12em] ${isHome ? 'text-teal-700' : 'text-blue-700'}`}>
            {isHome ? 'Gymproluxe All-In-One · Home Plan' : 'Commercial Gym Plan'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111318]">
            Plan Manager
          </h1>
          <p className="text-sm text-slate-500">
            Configure workout splits, target sets &amp; mass, attachment setups, and YouTube guides.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <div className="flex items-center bg-[#f1f1ed] p-0.5 rounded-lg border border-slate-900/[0.06]">
            <button
              onClick={() => onSwitchEnv('gym')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                activeEnv === 'gym'
                  ? 'bg-white text-[#111318] shadow-xs border border-slate-900/[0.06]'
                  : 'text-slate-500 hover:text-slate-800 border border-transparent'
              }`}
            >
              <Dumbbell className="w-3.5 h-3.5" /> Gym
            </button>
            <button
              onClick={() => onSwitchEnv('home')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                activeEnv === 'home'
                  ? 'bg-white text-teal-800 shadow-xs border border-teal-900/[0.1]'
                  : 'text-slate-500 hover:text-slate-800 border border-transparent'
              }`}
            >
              <Home className="w-3.5 h-3.5" /> Home
            </button>
          </div>

          <div className="flex items-center bg-[#f1f1ed] p-0.5 rounded-lg border border-slate-900/[0.06]">
            <button
              onClick={() => setActiveTab('editor')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === 'editor'
                  ? 'bg-[#111318] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#111318]'
              }`}
            >
              Visual Editor
            </button>
            <button
              onClick={() => setActiveTab('csv')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'csv'
                  ? 'bg-[#111318] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#111318]'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> CSV Import
            </button>
          </div>
        </div>
      </div>

      {isHome && (
        <div className="px-4 py-3 bg-teal-950/[0.035] border border-teal-900/[0.1] rounded-xl text-xs text-teal-950 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="font-semibold">All-In-One Kit Reference:</strong> {GYMPROLUXE_RESISTANCE_GUIDE.summary}
          </span>
        </div>
      )}

      {activeTab === 'editor' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Sidebar: Workout Days List */}
          <div className="lg:col-span-4 surface-card rounded-2xl p-4 space-y-3 self-start">
            <div className="flex items-center justify-between pb-3 border-b border-slate-900/[0.06]">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Workout Days</h2>
              <button
                id="add-new-routine-day-btn"
                onClick={handleOpenAddDay}
                className="px-2.5 py-1 bg-[#f6f6f3] hover:bg-slate-200/70 text-[#111318] rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                title="Add New Routine Day"
              >
                <Plus className="w-3.5 h-3.5" /> Add Day
              </button>
            </div>

            <div className="space-y-1.5">
              {plan.days.map((day) => {
                const isSelected = day.id === editingDayId;
                return (
                  <div
                    key={day.id}
                    onClick={() => setEditingDayId(day.id)}
                    className={`p-3 rounded-xl cursor-pointer transition-all flex items-center justify-between gap-2 border ${
                      isSelected
                        ? isHome
                          ? 'bg-teal-950/[0.04] border-teal-800/30 text-[#111318]'
                          : 'bg-[#f6f6f3] border-slate-900/20 text-[#111318]'
                        : 'bg-white border-transparent hover:bg-[#fafaf8] text-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{day.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {day.exercises.length} exercise{day.exercises.length === 1 ? '' : 's'}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditDay(day);
                        }}
                        className="p-1.5 text-slate-400 hover:text-[#111318] rounded-lg hover:bg-white transition-colors"
                        title="Rename Routine"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {plan.days.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteDay(day.id);
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                          title="Delete Routine"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main Panel: Exercise List */}
          <div className="lg:col-span-8">
            {currentDay && (
              <div className="surface-card rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-900/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#111318] tracking-tight">{currentDay.name}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {currentDay.description || 'Custom workout routine'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      id="plan-progression-suggestions-btn"
                      onClick={() => handleOpenProgressions(currentDay.id)}
                      className="px-3 py-2 bg-white hover:bg-slate-50 text-[#111318] font-semibold text-xs rounded-xl border border-slate-900/[0.12] transition-colors flex items-center gap-1.5"
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${isHome ? 'text-teal-700' : 'text-blue-700'}`} />
                      <span>Progressions</span>
                    </button>
                    <button
                      id="add-exercise-to-day-btn"
                      onClick={handleOpenNewExercise}
                      className={`px-3.5 py-2 text-white font-semibold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 ${
                        isHome ? 'bg-teal-700 hover:bg-teal-800' : 'bg-[#111318] hover:bg-slate-800'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" /> Add Exercise
                    </button>
                  </div>
                </div>

                {currentDay.exercises.length === 0 ? (
                  <div className="p-12 text-center">
                    <Dumbbell className="w-7 h-7 text-slate-300 mx-auto mb-2.5" />
                    <p className="text-sm font-semibold text-slate-700">No exercises scheduled yet</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Click “Add Exercise” above to start building this day.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-900/[0.06]">
                    {currentDay.exercises.map((ex, exIdx) => (
                      <div
                        key={ex.id}
                        className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[#fafaf8] transition-colors"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <span className="font-mono text-xs font-semibold text-slate-400 pt-0.5 w-5 shrink-0 tabular-nums">
                            {(exIdx + 1).toString().padStart(2, '0')}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-sm text-[#111318]">{ex.name}</h3>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#f1f1ed] text-slate-600">
                                {ex.category}
                              </span>
                              {ex.equipmentSetup && (
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-900/[0.08]">
                                  {ex.equipmentSetup}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 font-mono tabular-nums mt-1 flex items-center gap-3 flex-wrap">
                              <span>
                                {ex.targetSets} sets × {ex.targetReps}
                              </span>
                              <span className="text-slate-300">&bull;</span>
                              <span>
                                Target mass:{' '}
                                <strong className="text-[#111318]">
                                  {ex.targetWeight || 0} {ex.weightUnit}
                                </strong>
                              </span>
                            </div>
                            {ex.notes && (
                              <p className="text-xs text-slate-400 mt-1 line-clamp-1">{ex.notes}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 self-end md:self-auto shrink-0">
                          {ex.youtubeUrl && (
                            <button
                              onClick={() => onOpenVideo(ex)}
                              className="p-2 text-red-600 bg-white hover:bg-red-50 rounded-lg border border-slate-900/[0.1] hover:border-red-200 transition-colors"
                              title="Watch Video"
                            >
                              <Youtube className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <div className="flex items-center bg-[#f6f6f3] border border-slate-900/[0.06] rounded-lg p-0.5">
                            <button
                              onClick={() => handleMoveExercise(exIdx, 'up')}
                              disabled={exIdx === 0}
                              className="p-1.5 text-slate-500 hover:text-[#111318] disabled:opacity-25 rounded-md transition-colors"
                              title="Move Up"
                            >
                              <MoveUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleMoveExercise(exIdx, 'down')}
                              disabled={exIdx === currentDay.exercises.length - 1}
                              className="p-1.5 text-slate-500 hover:text-[#111318] disabled:opacity-25 rounded-md transition-colors"
                              title="Move Down"
                            >
                              <MoveDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            onClick={() => handleOpenEditExercise(ex)}
                            className="px-2.5 py-1.5 bg-white hover:bg-slate-50 text-[#111318] border border-slate-900/[0.1] rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>

                          <button
                            onClick={() => handleDeleteExercise(ex.id)}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Exercise"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* CSV IMPORT PANEL */
        <div className="surface-card rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#111318] flex items-center gap-2 tracking-tight">
              <FileSpreadsheet className="w-4 h-4 text-slate-600" /> Import Spreadsheet / CSV into{' '}
              {isHome ? 'Home (Gymproluxe)' : 'Gym'} Plan
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Export your Google Sheet as CSV (<strong>File &gt; Download &gt; .csv</strong>) or paste rows below to populate routines, target mass, and YouTube video links.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Plan Title
              </label>
              <input
                type="text"
                value={csvPlanTitle}
                onChange={(e) => setCsvPlanTitle(e.target.value)}
                className="w-full input-pro px-3 py-2 text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                CSV Data
              </label>
              <textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                rows={10}
                className="w-full input-pro bg-[#f6f6f3] p-3.5 text-xs font-mono text-slate-800 placeholder-slate-400"
                placeholder={`Day, Exercise Name, Category, Target Sets, Target Reps, Weight, Unit, YouTube Link, Notes
Day 1, BB Bench press, Chest, 4, 8-10, 60, kg, https://www.youtube.com/watch?v=rT7DgCr-3pg, Retract scapula
Day 1, Incline DB Bench press, Chest, 3, 10-12, 22, kg, https://www.youtube.com/watch?v=8iPEnn-ltC8, 30 deg incline`}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-slate-400">
                Columns: Day, Exercise, Category, Sets, Reps, Weight, Unit, YouTube URL, Notes, Setup
              </p>
              <button
                id="import-csv-action-btn"
                onClick={handleImportCSV}
                className="px-5 py-2.5 bg-[#111318] hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs transition-all flex items-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4" /> Import Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXERCISE EDIT / CREATE MODAL */}
      {editingExercise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-sm p-4">
          <div className="surface-modal rounded-2xl max-w-xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-900/[0.07]">
              <h3 className="text-base font-bold text-[#111318] tracking-tight">
                {isNewExercise ? 'Add New Exercise' : 'Edit Exercise'}
              </h3>
              <button
                onClick={() => setEditingExercise(null)}
                className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                  Exercise Name *
                </label>
                <input
                  type="text"
                  value={editingExercise.name}
                  onChange={(e) => setEditingExercise({ ...editingExercise, name: e.target.value })}
                  placeholder="e.g. Band & Bar Bench Press"
                  className="w-full input-pro px-3 py-2 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                    Muscle Group
                  </label>
                  <select
                    value={editingExercise.category}
                    onChange={(e) =>
                      setEditingExercise({ ...editingExercise, category: e.target.value as MuscleCategory })
                    }
                    className="w-full input-pro px-3 py-2 text-xs font-medium"
                  >
                    <option value="Chest">Chest</option>
                    <option value="Back">Back</option>
                    <option value="Legs">Legs</option>
                    <option value="Shoulders">Shoulders</option>
                    <option value="Arms">Arms</option>
                    <option value="Core">Core</option>
                    <option value="Cardio">Cardio</option>
                    <option value="Full Body">Full Body</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                    Target Sets
                  </label>
                  <input
                    type="number"
                    value={editingExercise.targetSets}
                    onChange={(e) =>
                      setEditingExercise({ ...editingExercise, targetSets: parseInt(e.target.value, 10) || 1 })
                    }
                    className="w-full input-pro px-3 py-2 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                    Target Reps
                  </label>
                  <input
                    type="text"
                    value={editingExercise.targetReps}
                    onChange={(e) => setEditingExercise({ ...editingExercise, targetReps: e.target.value })}
                    placeholder="8 - 12"
                    className="w-full input-pro px-3 py-2 text-xs font-mono font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                    Target Mass
                  </label>
                  <input
                    type="number"
                    value={editingExercise.targetWeight || 0}
                    onChange={(e) =>
                      setEditingExercise({ ...editingExercise, targetWeight: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full input-pro px-3 py-2 text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                    Unit
                  </label>
                  <select
                    value={editingExercise.weightUnit}
                    onChange={(e) =>
                      setEditingExercise({ ...editingExercise, weightUnit: e.target.value as WeightUnit })
                    }
                    className="w-full input-pro px-3 py-2 text-xs font-medium"
                  >
                    <option value="kg">kg</option>
                    <option value="lbs">lbs</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                  Equipment / Attachment Setup (Optional)
                </label>
                <input
                  type="text"
                  value={editingExercise.equipmentSetup || ''}
                  onChange={(e) =>
                    setEditingExercise({ ...editingExercise, equipmentSetup: e.target.value || undefined })
                  }
                  placeholder={
                    isHome ? 'e.g. Bar + Belt Tubes, Door Anchor + HIIT Bands + Handles' : 'e.g. Barbell, Cable Machine'
                  }
                  className="w-full input-pro px-3 py-2 text-xs font-medium"
                />
                {isHome && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {HOME_SETUP_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setEditingExercise({ ...editingExercise, equipmentSetup: preset })}
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border transition-colors ${
                          editingExercise.equipmentSetup === preset
                            ? 'bg-teal-700 text-white border-teal-700'
                            : 'bg-[#f6f6f3] text-slate-700 border-slate-900/[0.08] hover:bg-slate-200/70'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5 flex items-center justify-between">
                  <span>YouTube Video URL or ID</span>
                  {editingExercise.youtubeUrl && (
                    <a
                      href={getYouTubeWatchUrl(editingExercise.youtubeUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-red-600 hover:underline flex items-center gap-1 font-semibold normal-case tracking-normal"
                    >
                      Open Link <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </label>
                <input
                  type="text"
                  value={editingExercise.youtubeUrl}
                  onChange={(e) => setEditingExercise({ ...editingExercise, youtubeUrl: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full input-pro px-3 py-2 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                  Form Notes &amp; Setup Cues
                </label>
                <textarea
                  value={editingExercise.notes || ''}
                  onChange={(e) => setEditingExercise({ ...editingExercise, notes: e.target.value })}
                  rows={3}
                  placeholder="Key cues e.g., 'Keep elbows tucked 45 degrees, control 2-second lowering.'"
                  className="w-full input-pro p-2.5 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-900/[0.07]">
              <button
                onClick={() => setEditingExercise(null)}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-900/[0.1]"
              >
                Cancel
              </button>
              <button
                id="save-exercise-modal-btn"
                onClick={handleSaveExercise}
                className="px-5 py-2 bg-[#111318] hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save Exercise
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DAY MODAL */}
      {showDayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-sm p-4">
          <div className="surface-modal rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#111318] tracking-tight">
                {editingDayObj ? 'Rename Workout Day' : 'Add Workout Day'}
              </h3>
              <button
                onClick={() => setShowDayModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                  Routine Title *
                </label>
                <input
                  type="text"
                  value={dayNameInput}
                  onChange={(e) => setDayNameInput(e.target.value)}
                  placeholder="e.g. DAY 4: Upper Hypertrophy"
                  className="w-full input-pro px-3 py-2 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                  Description
                </label>
                <textarea
                  value={dayDescInput}
                  onChange={(e) => setDayDescInput(e.target.value)}
                  rows={2}
                  placeholder="e.g. Focus on upper back, delts, and arms."
                  className="w-full input-pro p-2.5 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-900/[0.07]">
              <button
                onClick={() => setShowDayModal(false)}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-900/[0.1]"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveDay}
                className="px-5 py-2 bg-[#111318] hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs"
              >
                Save Day
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Progression Modal */}
      <ProgressionModal
        isOpen={showProgressionModal}
        onClose={() => {
          setShowProgressionModal(false);
          setProgressionSuggestions(getProgressionSuggestions());
        }}
        suggestions={progressionSuggestions}
        plan={plan}
        onPlanUpdated={(updated) => {
          onPlanUpdated(updated);
          setProgressionSuggestions(getProgressionSuggestions());
        }}
        onOpenVideo={onOpenVideo}
      />
    </div>
  );
};
