import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Save, 
  Youtube, 
  Calendar, 
  FileSpreadsheet, 
  ExternalLink, 
  Sparkles, 
  RotateCcw,
  MoveUp,
  MoveDown,
  Check,
  X,
  Dumbbell,
  Home,
  Zap
} from 'lucide-react';
import { WorkoutPlan, WorkoutDay, Exercise, MuscleCategory, WeightUnit, ExerciseSuggestion, WorkoutSession, PlanEnvironment } from '../types';
import { GYMPROLUXE_RESISTANCE_GUIDE } from '../data/defaultPlans';
import { extractYouTubeId, getYouTubeWatchUrl } from '../utils/youtube';
import { parseCSVToPlan, saveWorkoutPlan, resetPlanToDefault, getProgressionSuggestions, saveProgressionSuggestions } from '../utils/storage';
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

  // Keep editingDayId valid when switching between Gym and Home plans
  useEffect(() => {
    const exists = plan.days.some((d) => d.id === editingDayId);
    if (!exists && plan.days[0]) {
      setEditingDayId(plan.days[0].id);
    }
  }, [plan, editingDayId]);
  
  // Progression Modal state
  const [showProgressionModal, setShowProgressionModal] = useState(false);
  const [progressionSuggestions, setProgressionSuggestions] = useState<ExerciseSuggestion[]>(() => getProgressionSuggestions());

  // Day Modal State
  const [showDayModal, setShowDayModal] = useState(false);
  const [dayNameInput, setDayNameInput] = useState('');
  const [dayDescInput, setDayDescInput] = useState('');
  const [editingDayObj, setEditingDayObj] = useState<WorkoutDay | null>(null);

  // CSV Import State
  const [csvText, setCsvText] = useState('');
  const [csvPlanTitle, setCsvPlanTitle] = useState(isHome ? 'My Custom Home Band Plan' : 'My Custom Gym Plan');

  // Currently selected day object
  const currentDay = plan.days.find((d) => d.id === editingDayId) || plan.days[0];

  // Open Exercise Modal for creating new exercise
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

  // Open Exercise Modal for editing
  const handleOpenEditExercise = (ex: Exercise) => {
    setEditingExercise({ ...ex });
    setIsNewExercise(false);
  };

  // Save Exercise changes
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
        return {
          ...day,
          exercises: newExercises,
        };
      }
      return day;
    });

    const updatedPlan: WorkoutPlan = {
      ...plan,
      days: updatedDays,
    };

    saveWorkoutPlan(updatedPlan);
    onPlanUpdated(updatedPlan);
    setEditingExercise(null);
  };

  // Delete Exercise
  const handleDeleteExercise = (exId: string) => {
    if (!confirm('Are you sure you want to delete this exercise from the plan?')) return;

    const updatedDays = plan.days.map((day) => {
      if (day.id === editingDayId) {
        return {
          ...day,
          exercises: day.exercises.filter((e) => e.id !== exId),
        };
      }
      return day;
    });

    const updatedPlan: WorkoutPlan = {
      ...plan,
      days: updatedDays,
    };

    saveWorkoutPlan(updatedPlan);
    onPlanUpdated(updatedPlan);
  };

  // Move exercise up/down
  const handleMoveExercise = (exIdx: number, direction: 'up' | 'down') => {
    if (!currentDay) return;
    const exercises = [...currentDay.exercises];
    const targetIdx = direction === 'up' ? exIdx - 1 : exIdx + 1;

    if (targetIdx < 0 || targetIdx >= exercises.length) return;

    const temp = exercises[exIdx];
    exercises[exIdx] = exercises[targetIdx];
    exercises[targetIdx] = temp;

    const updatedDays = plan.days.map((day) =>
      day.id === editingDayId ? { ...day, exercises } : day
    );

    const updatedPlan = { ...plan, days: updatedDays };
    saveWorkoutPlan(updatedPlan);
    onPlanUpdated(updatedPlan);
  };

  // Day Management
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
      // Edit existing
      updatedDays = updatedDays.map((d) =>
        d.id === editingDayObj.id
          ? { ...d, name: dayNameInput, description: dayDescInput }
          : d
      );
    } else {
      // Create new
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
    saveWorkoutPlan(updatedPlan);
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
    saveWorkoutPlan(updatedPlan);
    onPlanUpdated(updatedPlan);
    setEditingDayId(updatedDays[0].id);
  };

  // Process CSV Import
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
    <div className="space-y-5 pb-12 text-slate-900">
      {/* Top Banner & Sub-Tabs */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm text-slate-900 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2 tracking-tight">
                <Calendar className={`w-5 h-5 ${isHome ? 'text-teal-600' : 'text-indigo-600'}`} /> Plan &amp; Exercise Manager
              </h2>
              <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border ${
                isHome
                  ? 'bg-teal-50 text-teal-700 border-teal-200'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
              }`}>
                {isHome ? 'Editing: Gymproluxe All-In-One Home Plan' : 'Editing: Commercial Gym Plan'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {isHome
                ? 'Customize your Gymproluxe All-In-One home routines, attachment setups, target resistance mass (kg/lbs), and YouTube guides.'
                : 'Customize workout routines, add exercises, update target reps/weight, or set custom YouTube video form links.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Plan Switch */}
            <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button
                onClick={() => onSwitchEnv('gym')}
                className={`px-2.5 py-1 rounded text-xs font-bold transition-all flex items-center gap-1 ${
                  activeEnv === 'gym' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Dumbbell className="w-3.5 h-3.5" /> Gym
              </button>
              <button
                onClick={() => onSwitchEnv('home')}
                className={`px-2.5 py-1 rounded text-xs font-bold transition-all flex items-center gap-1 ${
                  activeEnv === 'home' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Home className="w-3.5 h-3.5" /> Home
              </button>
            </div>

            {/* Sub Navigation */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button
                onClick={() => setActiveTab('editor')}
                className={`px-3 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'editor'
                    ? isHome
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Dumbbell className="w-3.5 h-3.5" /> Visual Editor
              </button>
              <button
                onClick={() => setActiveTab('csv')}
                className={`px-3 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'csv'
                    ? isHome
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> CSV Import
              </button>
            </div>
          </div>
        </div>

        {isHome && (
          <div className="px-3.5 py-2 bg-teal-50/70 border border-teal-200 rounded-lg text-[11px] text-teal-900 flex flex-wrap items-center justify-between gap-2">
            <span><strong>Gymproluxe All-In-One Kit:</strong> {GYMPROLUXE_RESISTANCE_GUIDE.summary}</span>
          </div>
        )}
      </div>

      {activeTab === 'editor' ? (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Sidebar: Workout Days List */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
              <h3 className="font-bold text-xs text-slate-500 uppercase tracking-widest">Workout Routines</h3>
              <button
                id="add-new-routine-day-btn"
                onClick={handleOpenAddDay}
                className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded text-[10px] font-bold flex items-center gap-1 transition-colors"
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
                    className={`p-3 rounded border cursor-pointer transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-indigo-50 border-2 border-indigo-600 text-indigo-950 font-bold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="truncate pr-2">
                      <div className="text-[10px] text-indigo-600 font-bold">{day.exercises.length} Exercises</div>
                      <div className="text-xs truncate font-bold">{day.name}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditDay(day);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded"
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
                          className="p-1 text-slate-400 hover:text-red-600 rounded"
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

          {/* Main Panel: Exercise Cards for Selected Routine Day */}
          <div className="lg:col-span-3 space-y-4">
            {currentDay ? (
              <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{currentDay.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{currentDay.description || 'Custom workout routine'}</p>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      id="plan-progression-suggestions-btn"
                      onClick={() => handleOpenProgressions(currentDay.id)}
                      className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded border border-indigo-200 transition-colors flex items-center gap-1.5"
                      title="Review progressive strength & stamina exercises"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Progressive Suggestions
                    </button>
                    <button
                      id="add-exercise-to-day-btn"
                      onClick={handleOpenNewExercise}
                      className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded shadow-sm transition-all flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[3]" /> Add Exercise
                    </button>
                  </div>
                </div>

                {/* Exercises Table / Cards */}
                {currentDay.exercises.length === 0 ? (
                  <div className="p-10 text-center bg-slate-50/50 rounded border border-slate-200">
                    <Dumbbell className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-slate-700 text-xs font-semibold">No exercises added to this routine yet.</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Click "Add Exercise" above to start building your workout.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {currentDay.exercises.map((ex, exIdx) => (
                      <div
                        key={ex.id}
                        className="p-3.5 bg-white border border-slate-200 rounded flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors"
                      >
                        <div className="flex items-start gap-3">
                          <div className="text-slate-400 font-mono text-xs font-bold pt-0.5">#{exIdx + 1}</div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-bold text-slate-900 text-sm">{ex.name}</h4>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                {ex.category}
                              </span>
                              {ex.equipmentSetup && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                                  {ex.equipmentSetup}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 font-medium mt-0.5 flex items-center gap-3">
                              <span>Target: <strong className="text-slate-800">{ex.targetSets} sets × {ex.targetReps} reps</strong></span>
                              <span>Target Weight: <strong className="text-slate-800">{ex.targetWeight || 0} {ex.weightUnit}</strong></span>
                            </div>
                            {ex.notes && (
                              <p className="text-[11px] text-slate-400 italic mt-0.5 line-clamp-1">"{ex.notes}"</p>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5 self-end md:self-auto">
                          {ex.youtubeUrl && (
                            <button
                              onClick={() => onOpenVideo(ex)}
                              className="p-1.5 text-red-600 bg-red-50 hover:bg-red-100 rounded border border-red-200 text-xs font-semibold flex items-center gap-1 transition-colors"
                              title="Watch Video"
                            >
                              <Youtube className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <div className="flex items-center bg-slate-50 border border-slate-200 rounded p-0.5">
                            <button
                              onClick={() => handleMoveExercise(exIdx, 'up')}
                              disabled={exIdx === 0}
                              className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30"
                              title="Move Up"
                            >
                              <MoveUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleMoveExercise(exIdx, 'down')}
                              disabled={exIdx === currentDay.exercises.length - 1}
                              className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30"
                              title="Move Down"
                            >
                              <MoveDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            onClick={() => handleOpenEditExercise(ex)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded text-xs font-semibold flex items-center gap-1 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>

                          <button
                            onClick={() => handleDeleteExercise(ex.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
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
            ) : null}
          </div>
        </div>
      ) : (
        /* GOOGLE SHEETS / CSV IMPORT PANEL */
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-5 text-slate-900">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-indigo-600" /> Import Google Sheet or CSV Workout Plan
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Export your Google Sheet as CSV (<strong>File &gt; Download &gt; Comma-separated values .csv</strong>) or paste raw CSV lines below to automatically populate your routines, exercises, and YouTube links!
            </p>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Plan Title
              </label>
              <input
                type="text"
                value={csvPlanTitle}
                onChange={(e) => setCsvPlanTitle(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-semibold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Paste CSV Data
              </label>
              <textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                rows={10}
                className="w-full bg-slate-50 border border-slate-200 rounded p-3 text-xs font-mono text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-600"
                placeholder={`Day, Exercise Name, Category, Target Sets, Target Reps, Weight, Unit, YouTube Link, Notes
Day 1, BB Bench press, Chest, 4, 8-10, 60, kg, https://www.youtube.com/watch?v=rT7DgCr-3pg, Retract scapula
Day 1, Incline DB Bench press, Chest, 3, 10-12, 22, kg, https://www.youtube.com/watch?v=8iPEnn-ltC8, 30 deg incline
Day 2, Decline leg press, Legs, 4, 10-12, 100, kg, https://www.youtube.com/watch?v=IZxyjW7MPJQ, Control descent`}
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <p className="text-[11px] text-slate-400">
                Columns order: Day, Exercise, Category, Sets, Reps, Weight, Unit, YouTube URL, Notes
              </p>
              <button
                id="import-csv-action-btn"
                onClick={handleImportCSV}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded shadow transition-all flex items-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4" /> Load Plan from CSV
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXERCISE EDIT / CREATE MODAL */}
      {editingExercise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Dumbbell className="w-5 h-5 text-indigo-600" />
                {isNewExercise ? 'Add New Exercise' : 'Edit Exercise'}
              </h3>
              <button
                onClick={() => setEditingExercise(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-1">
                  Exercise Name *
                </label>
                <input
                  type="text"
                  value={editingExercise.name}
                  onChange={(e) => setEditingExercise({ ...editingExercise, name: e.target.value })}
                  placeholder="e.g. Incline Dumbbell Bench Press"
                  className="w-full bg-white border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-1">
                    Muscle Category
                  </label>
                  <select
                    value={editingExercise.category}
                    onChange={(e) => setEditingExercise({ ...editingExercise, category: e.target.value as MuscleCategory })}
                    className="w-full bg-white border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-medium"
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
                  <label className="block font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-1">
                    Target Sets
                  </label>
                  <input
                    type="number"
                    value={editingExercise.targetSets}
                    onChange={(e) => setEditingExercise({ ...editingExercise, targetSets: parseInt(e.target.value, 10) || 1 })}
                    className="w-full bg-white border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-1">
                    Target Reps
                  </label>
                  <input
                    type="text"
                    value={editingExercise.targetReps}
                    onChange={(e) => setEditingExercise({ ...editingExercise, targetReps: e.target.value })}
                    placeholder="8 - 12"
                    className="w-full bg-white border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-1">
                    Target Weight
                  </label>
                  <input
                    type="number"
                    value={editingExercise.targetWeight || 0}
                    onChange={(e) => setEditingExercise({ ...editingExercise, targetWeight: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-white border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-1">
                    Unit
                  </label>
                  <select
                    value={editingExercise.weightUnit}
                    onChange={(e) => setEditingExercise({ ...editingExercise, weightUnit: e.target.value as WeightUnit })}
                    className="w-full bg-white border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-medium"
                  >
                    <option value="kg">kg</option>
                    <option value="lbs">lbs</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-1">
                  Equipment / Attachment Setup (Optional)
                </label>
                <input
                  type="text"
                  value={editingExercise.equipmentSetup || ''}
                  onChange={(e) => setEditingExercise({ ...editingExercise, equipmentSetup: e.target.value || undefined })}
                  placeholder={isHome ? 'e.g. Bar + Belt Tubes, Door Anchor + HIIT Bands + Handles' : 'e.g. Barbell, Cable Machine, Dumbbells'}
                  className="w-full bg-white border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-medium"
                />
                {isHome && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {HOME_SETUP_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setEditingExercise({ ...editingExercise, equipmentSetup: preset })}
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded border transition-colors ${
                          editingExercise.equipmentSetup === preset
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-teal-50/70 text-teal-800 border-teal-200 hover:bg-teal-100'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-1 flex items-center justify-between">
                  <span>YouTube Video URL or ID</span>
                  {editingExercise.youtubeUrl && (
                    <a
                      href={getYouTubeWatchUrl(editingExercise.youtubeUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-red-600 hover:underline flex items-center gap-1 font-normal"
                    >
                      Test Video <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingExercise.youtubeUrl}
                    onChange={(e) => setEditingExercise({ ...editingExercise, youtubeUrl: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full bg-white border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-1">
                  Form Notes & Technique Tips
                </label>
                <textarea
                  value={editingExercise.notes || ''}
                  onChange={(e) => setEditingExercise({ ...editingExercise, notes: e.target.value })}
                  rows={3}
                  placeholder="Key form cues e.g., 'Keep elbows tucked 45 degrees, drive through feet.'"
                  className="w-full bg-white border border-slate-200 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                onClick={() => setEditingExercise(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded"
              >
                Cancel
              </button>
              <button
                id="save-exercise-modal-btn"
                onClick={handleSaveExercise}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded shadow-sm flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" /> Save Exercise
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DAY MODAL */}
      {showDayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4 text-slate-900">
            <h3 className="text-base font-bold text-slate-900">
              {editingDayObj ? 'Rename Routine Day' : 'Add New Workout Routine'}
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-1">
                  Routine Title *
                </label>
                <input
                  type="text"
                  value={dayNameInput}
                  onChange={(e) => setDayNameInput(e.target.value)}
                  placeholder="e.g. Day 5: Arms & Abs"
                  className="w-full bg-white border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-1">
                  Description
                </label>
                <textarea
                  value={dayDescInput}
                  onChange={(e) => setDayDescInput(e.target.value)}
                  rows={2}
                  placeholder="e.g. High intensity bicep and tricep supersets."
                  className="w-full bg-white border border-slate-200 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                onClick={() => setShowDayModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveDay}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded shadow-sm"
              >
                Save Routine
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
