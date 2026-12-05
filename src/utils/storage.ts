import { WorkoutPlan, WorkoutSession, Exercise, ExerciseSuggestion, PlanEnvironment, SwimSession } from '../types';
import { DEFAULT_WORKOUT_PLAN, GYMPROLUXE_HOME_PLAN, DEFAULT_PLANS_BY_ENV } from '../data/defaultPlans';
import { extractYouTubeId } from './youtube';

const GYM_PLAN_STORAGE_KEY = 'gym_workout_plan_v5';
const HOME_PLAN_STORAGE_KEY = 'home_workout_plan_v1';
const ACTIVE_ENV_STORAGE_KEY = 'active_plan_env_v1';
const SESSIONS_STORAGE_KEY = 'gym_workout_sessions_v1';
const SWIM_SESSIONS_STORAGE_KEY = 'ironlog_swim_sessions_v1';
const ACTIVE_SESSION_STORAGE_KEY = 'gym_active_workout_v1';
const SUGGESTIONS_STORAGE_KEY = 'gym_progression_suggestions_v1';

function getPlanStorageKey(env: PlanEnvironment): string {
  return env === 'home' ? HOME_PLAN_STORAGE_KEY : GYM_PLAN_STORAGE_KEY;
}

export function getActivePlanEnv(): PlanEnvironment {
  try {
    const val = localStorage.getItem(ACTIVE_ENV_STORAGE_KEY);
    if (val === 'home' || val === 'gym') {
      return val;
    }
  } catch (err) {
    console.error('Error reading active plan environment:', err);
  }
  return 'gym';
}

export function setActivePlanEnv(env: PlanEnvironment): void {
  try {
    localStorage.setItem(ACTIVE_ENV_STORAGE_KEY, env);
  } catch (err) {
    console.error('Error saving active plan environment:', err);
  }
}

export function getPlanByEnv(env: PlanEnvironment): WorkoutPlan {
  const key = getPlanStorageKey(env);
  const fallback = env === 'home' ? GYMPROLUXE_HOME_PLAN : DEFAULT_WORKOUT_PLAN;
  try {
    const data = localStorage.getItem(key);
    if (data) {
      const parsed = JSON.parse(data) as WorkoutPlan;
      if (parsed && parsed.days && Array.isArray(parsed.days) && parsed.days.length > 0) {
        return {
          ...parsed,
          environment: parsed.environment || env,
          equipment: parsed.equipment || fallback.equipment,
        };
      }
    }
  } catch (err) {
    console.error(`Error loading ${env} workout plan from storage:`, err);
  }

  // Save seed default plan
  saveWorkoutPlan(fallback, env);
  return fallback;
}

export function getAllPlans(): Record<PlanEnvironment, WorkoutPlan> {
  return {
    gym: getPlanByEnv('gym'),
    home: getPlanByEnv('home'),
  };
}

export function getWorkoutPlan(env?: PlanEnvironment): WorkoutPlan {
  return getPlanByEnv(env || getActivePlanEnv());
}

export function saveWorkoutPlan(plan: WorkoutPlan, env?: PlanEnvironment): void {
  try {
    const targetEnv: PlanEnvironment = env || plan.environment || getActivePlanEnv();
    const updated: WorkoutPlan = {
      ...plan,
      environment: targetEnv,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(getPlanStorageKey(targetEnv), JSON.stringify(updated));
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

export function getSwimSessions(): SwimSession[] {
  try {
    const data = localStorage.getItem(SWIM_SESSIONS_STORAGE_KEY);
    if (data) {
      return JSON.parse(data) as SwimSession[];
    }
  } catch (err) {
    console.error('Error loading swim sessions:', err);
  }
  return [];
}

export function saveSwimSession(session: SwimSession): SwimSession[] {
  try {
    const sessions = getSwimSessions();
    const existingIdx = sessions.findIndex((s) => s.id === session.id);
    if (existingIdx >= 0) {
      sessions[existingIdx] = session;
    } else {
      sessions.unshift(session);
    }
    sessions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    localStorage.setItem(SWIM_SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    return sessions;
  } catch (err) {
    console.error('Error saving swim session:', err);
    return getSwimSessions();
  }
}

export function deleteSwimSession(sessionId: string): SwimSession[] {
  try {
    const sessions = getSwimSessions().filter((s) => s.id !== sessionId);
    localStorage.setItem(SWIM_SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    return sessions;
  } catch (err) {
    console.error('Error deleting swim session:', err);
    return getSwimSessions();
  }
}

export function resetPlanToDefault(env?: PlanEnvironment): WorkoutPlan {
  const targetEnv = env || getActivePlanEnv();
  const preset = DEFAULT_PLANS_BY_ENV[targetEnv];
  saveWorkoutPlan(preset, targetEnv);
  return preset;
}

export function exportBackupJSON(): string {
  const activeEnv = getActivePlanEnv();
  const plans = getAllPlans();
  const sessions = getWorkoutSessions();
  const swimSessions = getSwimSessions();
  return JSON.stringify(
    {
      version: 3,
      activeEnv,
      plan: plans[activeEnv],
      plans,
      sessions,
      swimSessions,
    },
    null,
    2
  );
}

export function importBackupJSON(jsonStr: string): boolean {
  try {
    const data = JSON.parse(jsonStr);
    if (data.plans) {
      if (data.plans.gym && data.plans.gym.days) {
        saveWorkoutPlan(data.plans.gym, 'gym');
      }
      if (data.plans.home && data.plans.home.days) {
        saveWorkoutPlan(data.plans.home, 'home');
      }
    } else if (data.plan && data.plan.days) {
      const env: PlanEnvironment = data.plan.environment === 'home' ? 'home' : 'gym';
      saveWorkoutPlan(data.plan, env);
    }
    if (data.activeEnv === 'home' || data.activeEnv === 'gym') {
      setActivePlanEnv(data.activeEnv);
    }
    if (Array.isArray(data.sessions)) {
      localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(data.sessions));
    }
    if (Array.isArray(data.swimSessions)) {
      localStorage.setItem(SWIM_SESSIONS_STORAGE_KEY, JSON.stringify(data.swimSessions));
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
export function parseCSVToPlan(
  csvText: string,
  planTitle: string = 'Imported Gym Plan',
  environment: PlanEnvironment = 'gym'
): WorkoutPlan | null {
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
      const equipmentSetup = cleaned[9] || undefined;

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
        equipmentSetup,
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
      id: `imported-plan-${environment}-${Date.now()}`,
      title: planTitle,
      description: 'Workout plan imported strictly from spreadsheet / CSV source.',
      environment,
      equipment: environment === 'home' ? 'Gymproluxe All-In-One Portable Gym' : 'Commercial Gym',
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

  saveWorkoutPlan(updatedPlan, updatedPlan.environment);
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

  if (sugIdx < 0) {
    return { updatedPlan: getWorkoutPlan(), suggestion: null };
  }

  const sug = suggestions[sugIdx];
  const targetEnv: PlanEnvironment = sug.planEnvironment || getActivePlanEnv();
  const currentPlan = getPlanByEnv(targetEnv);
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

  if (sugIdx < 0) {
    return { updatedPlan: getWorkoutPlan(), suggestion: null };
  }

  const sug = suggestions[sugIdx];
  const targetEnv: PlanEnvironment = sug.planEnvironment || getActivePlanEnv();
  const currentPlan = getPlanByEnv(targetEnv);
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
