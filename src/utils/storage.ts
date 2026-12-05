import { WorkoutPlan, WorkoutSession, Exercise, ExerciseSuggestion } from '../types';
import { DEFAULT_WORKOUT_PLAN } from '../data/defaultPlans';
import { extractYouTubeId } from './youtube';

const PLAN_STORAGE_KEY = 'gym_workout_plan_v5';
const SESSIONS_STORAGE_KEY = 'gym_workout_sessions_v1';
const ACTIVE_SESSION_STORAGE_KEY = 'gym_active_workout_v1';
const SUGGESTIONS_STORAGE_KEY = 'gym_progression_suggestions_v1';

export function getWorkoutPlan(): WorkoutPlan {
  try {
    const data = localStorage.getItem(PLAN_STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data) as WorkoutPlan;
      if (parsed && parsed.days && Array.isArray(parsed.days) && parsed.days.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Error loading workout plan from storage:', err);
  }
  
  // Save seed default plan
  saveWorkoutPlan(DEFAULT_WORKOUT_PLAN);
  return DEFAULT_WORKOUT_PLAN;
}

export function saveWorkoutPlan(plan: WorkoutPlan): void {
  try {
    const updated = {
      ...plan,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Error saving workout plan:', err);
  }
}

export function getWorkoutSessions(): WorkoutSession[] {
  try {
    const data = localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (data) {
      return JSON.parse(data) as WorkoutSession[];
    }
  } catch (err) {
    console.error('Error loading workout sessions:', err);
  }
  return [];
}

export function saveWorkoutSession(session: WorkoutSession): void {
  try {
    const sessions = getWorkoutSessions();
    const existingIdx = sessions.findIndex((s) => s.id === session.id);
    if (existingIdx >= 0) {
      sessions[existingIdx] = session;
    } else {
      sessions.unshift(session); // Newest first
    }
    localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
  } catch (err) {
    console.error('Error saving workout session:', err);
  }
}

export function deleteWorkoutSession(sessionId: string): void {
  try {
    const sessions = getWorkoutSessions().filter((s) => s.id !== sessionId);
    localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
  } catch (err) {
    console.error('Error deleting workout session:', err);
  }
}

export function getActiveSession(): WorkoutSession | null {
  try {
    const data = localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
    if (data) {
      return JSON.parse(data) as WorkoutSession;
    }
  } catch (err) {
    console.error('Error loading active session:', err);
  }
  return null;
}

export function saveActiveSession(session: WorkoutSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch (err) {
    console.error('Error saving active session:', err);
  }
}

export function resetPlanToDefault(): WorkoutPlan {
  saveWorkoutPlan(DEFAULT_WORKOUT_PLAN);
  return DEFAULT_WORKOUT_PLAN;
}

export function exportBackupJSON(): string {
  const plan = getWorkoutPlan();
  const sessions = getWorkoutSessions();
  return JSON.stringify({ version: 1, plan, sessions }, null, 2);
}

export function importBackupJSON(jsonStr: string): boolean {
  try {
    const data = JSON.parse(jsonStr);
    if (data.plan && data.plan.days) {
      saveWorkoutPlan(data.plan);
    }
    if (Array.isArray(data.sessions)) {
      localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(data.sessions));
    }
    return true;
  } catch (err) {
    console.error('Failed to import backup JSON:', err);
    return false;
  }
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim().replace(/^"|"$/g, ''));
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim().replace(/^"|"$/g, ''));
  return result;
}

/**
 * Parses Google Sheets exported CSV text into a structured WorkoutPlan
 * Standard expected CSV columns: Day, Exercise Name, Category, Sets, Reps, Weight, Unit, YouTube Link, Notes
 */
export function parseCSVToPlan(csvText: string, planTitle: string = 'Imported Gym Plan'): WorkoutPlan | null {
  try {
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return null;

    const daysMap: Map<string, Exercise[]> = new Map();

    // Skip header line if present
    let startIndex = 0;
    const firstLineLower = lines[0].toLowerCase();
    if (firstLineLower.includes('day') || firstLineLower.includes('exercise') || firstLineLower.includes('set')) {
      startIndex = 1;
    }

    for (let i = startIndex; i < lines.length; i++) {
      const cleaned = parseCSVLine(lines[i]);

      if (cleaned.length < 2 || !cleaned[1]) continue;

      const dayName = cleaned[0] || 'Day 1: Workout';
      const exerciseName = cleaned[1];
      const category = (cleaned[2] as any) || 'Other';
      const targetSets = parseInt(cleaned[3], 10) || 3;
      const targetReps = cleaned[4] || '10';
      const targetWeight = parseFloat(cleaned[5]) || 0;
      const weightUnit = (cleaned[6]?.toLowerCase() === 'lbs' ? 'lbs' : 'kg');
      const youtubeUrl = cleaned[7] || '';
      const notes = cleaned[8] || '';

      const ex: Exercise = {
        id: `imp-ex-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        name: exerciseName,
        category: category as any,
        targetSets,
        targetReps,
        targetWeight,
        weightUnit,
        youtubeUrl,
        youtubeVideoId: extractYouTubeId(youtubeUrl),
        notes,
      };

      if (!daysMap.has(dayName)) {
        daysMap.set(dayName, []);
      }
      daysMap.get(dayName)!.push(ex);
    }

    if (daysMap.size === 0) return null;

    const days = Array.from(daysMap.entries()).map(([name, exercises], idx) => ({
      id: `imp-day-${idx + 1}-${Date.now()}`,
      name,
      description: `Routine imported with ${exercises.length} exercise${exercises.length === 1 ? '' : 's'} from spreadsheet.`,
      exercises,
    }));

    return {
      id: `imported-plan-${Date.now()}`,
      title: planTitle,
      description: 'Workout plan imported strictly from spreadsheet / CSV source.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      days,
    };
  } catch (err) {
    console.error('Error parsing CSV:', err);
    return null;
  }
}

/**
 * Retrieves all stored progression suggestions (strength and stamina)
 */
export function getProgressionSuggestions(): ExerciseSuggestion[] {
  try {
    const data = localStorage.getItem(SUGGESTIONS_STORAGE_KEY);
    if (data) {
      return JSON.parse(data) as ExerciseSuggestion[];
    }
  } catch (err) {
    console.error('Error loading progression suggestions:', err);
  }
  return [];
}

/**
 * Persists progression suggestions list
 */
export function saveProgressionSuggestions(suggestions: ExerciseSuggestion[]): void {
  try {
    localStorage.setItem(SUGGESTIONS_STORAGE_KEY, JSON.stringify(suggestions));
  } catch (err) {
    console.error('Error saving progression suggestions:', err);
  }
}

/**
 * Replaces an existing exercise in a plan's specific day with a new progressive exercise
 */
export function replaceExerciseInPlan(
  plan: WorkoutPlan,
  dayId: string,
  oldExerciseId: string,
  newExercise: Exercise
): WorkoutPlan {
  const updatedDays = plan.days.map((day) => {
    if (day.id === dayId) {
      const updatedExercises = day.exercises.map((ex) => {
        if (ex.id === oldExerciseId) {
          return {
            ...newExercise,
            id: `ex-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          };
        }
        return ex;
      });
      return {
        ...day,
        exercises: updatedExercises,
      };
    }
    return day;
  });

  const updatedPlan: WorkoutPlan = {
    ...plan,
    days: updatedDays,
    updatedAt: new Date().toISOString(),
  };

  saveWorkoutPlan(updatedPlan);
  return updatedPlan;
}

/**
 * Accepts a progression recommendation and immediately replaces the previous activity in the routine
 */
export function acceptProgressionSuggestion(
  suggestionId: string,
  customReplaceExerciseId?: string
): { updatedPlan: WorkoutPlan; suggestion: ExerciseSuggestion | null } {
  const suggestions = getProgressionSuggestions();
  const sugIdx = suggestions.findIndex((s) => s.id === suggestionId);
  const currentPlan = getWorkoutPlan();

  if (sugIdx < 0) {
    return { updatedPlan: currentPlan, suggestion: null };
  }

  const sug = suggestions[sugIdx];
  const replaceTargetId = customReplaceExerciseId || sug.replacesExerciseId;

  // Find the exercise being replaced to save as a backup for undo
  const day = currentPlan.days.find((d) => d.id === sug.targetDayId);
  const oldEx = day?.exercises.find((e) => e.id === replaceTargetId);

  const updatedPlan = replaceExerciseInPlan(
    currentPlan,
    sug.targetDayId,
    replaceTargetId,
    sug.newExercise
  );

  sug.status = 'accepted';
  if (oldEx) {
    sug.replacesExerciseId = oldEx.id;
    sug.replacesExerciseName = oldEx.name;
    sug.replacedExerciseBackup = oldEx;
  }
  suggestions[sugIdx] = sug;
  saveProgressionSuggestions(suggestions);

  return { updatedPlan, suggestion: sug };
}

/**
 * Declines a progression recommendation
 */
export function declineProgressionSuggestion(
  suggestionId: string
): { suggestion: ExerciseSuggestion | null } {
  const suggestions = getProgressionSuggestions();
  const sugIdx = suggestions.findIndex((s) => s.id === suggestionId);
  if (sugIdx < 0) {
    return { suggestion: null };
  }

  const sug = suggestions[sugIdx];
  sug.status = 'declined';
  suggestions[sugIdx] = sug;
  saveProgressionSuggestions(suggestions);

  return { suggestion: sug };
}

/**
 * Undoes an accepted suggestion by restoring the previous exercise
 */
export function undoProgressionSuggestion(
  suggestionId: string
): { updatedPlan: WorkoutPlan; suggestion: ExerciseSuggestion | null } {
  const suggestions = getProgressionSuggestions();
  const sugIdx = suggestions.findIndex((s) => s.id === suggestionId);
  const currentPlan = getWorkoutPlan();

  if (sugIdx < 0) {
    return { updatedPlan: currentPlan, suggestion: null };
  }

  const sug = suggestions[sugIdx];
  let updatedPlan = currentPlan;

  if (sug.status === 'accepted' && sug.replacedExerciseBackup) {
    // Revert plan back to replaced exercise backup
    const day = currentPlan.days.find((d) => d.id === sug.targetDayId);
    if (day) {
      // Find the exercise that has the newExercise name
      const currNewEx = day.exercises.find((e) => e.name.toLowerCase() === sug.newExercise.name.toLowerCase());
      if (currNewEx) {
        updatedPlan = replaceExerciseInPlan(
          currentPlan,
          sug.targetDayId,
          currNewEx.id,
          sug.replacedExerciseBackup
        );
      }
    }
  }

  sug.status = 'pending';
  suggestions[sugIdx] = sug;
  saveProgressionSuggestions(suggestions);

  return { updatedPlan, suggestion: sug };
}
