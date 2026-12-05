export type MuscleCategory = 
  | 'Chest'
  | 'Back'
  | 'Legs'
  | 'Shoulders'
  | 'Arms'
  | 'Core'
  | 'Cardio'
  | 'Full Body'
  | 'Other';

export type WeightUnit = 'kg' | 'lbs';

export type PlanEnvironment = 'gym' | 'home';

export interface Exercise {
  id: string;
  name: string;
  category: MuscleCategory;
  targetSets: number;
  targetReps: string; // e.g. "8-12", "10", "12-15"
  targetWeight?: number;
  weightUnit: WeightUnit;
  youtubeUrl: string;
  youtubeVideoId: string;
  notes?: string;
  restSeconds?: number;
  equipmentSetup?: string; // e.g. "Bar + Belt Tubes", "Door Anchor + HIIT Bands"
}

export interface WorkoutDay {
  id: string;
  name: string; // e.g. "Day 1: Push (Chest & Shoulders)"
  description?: string;
  exercises: Exercise[];
}

export interface WorkoutPlan {
  id: string;
  title: string;
  description: string;
  environment?: PlanEnvironment;
  equipment?: string;
  days: WorkoutDay[];
  createdAt: string;
  updatedAt: string;
}

export type CompletionStatus = 'completed' | 'modified' | 'skipped';

export interface ExerciseSetLog {
  setNumber: number;
  targetReps: string;
  targetWeight: number;
  actualReps: number;
  actualWeight: number;
  completed: boolean;
  actualMinutes?: number;
  actualSeconds?: number;
}

export interface ExerciseSessionLog {
  exerciseId: string;
  exerciseName: string;
  category: MuscleCategory;
  status: CompletionStatus;
  modifiedNotes?: string; // MANDATORY if status !== 'completed'
  sets: ExerciseSetLog[];
  totalVolume: number; // Sum of (actualWeight * actualReps) for completed sets
}

export interface WorkoutSession {
  id: string;
  planId: string;
  planTitle?: string;
  environment?: PlanEnvironment;
  dayId: string;
  dayName: string;
  startTime: string; // ISO string
  endTime?: string; // ISO string
  durationSeconds: number;
  exerciseLogs: ExerciseSessionLog[];
  overallNotes?: string;
  isFinished: boolean;
}

export function isNoWeightExercise(name?: string): boolean {
  if (!name) return false;
  const lower = name.toLowerCase().trim();
  return (
    lower.includes('500m row') ||
    lower.includes('250m ski erg') ||
    lower.includes('ski erg') ||
    lower.includes('back supported knee raise') ||
    lower.includes('knee raise') ||
    (lower.includes('500m') && lower.includes('row')) ||
    (lower.includes('250m') && lower.includes('ski'))
  );
}

export function isTimedCardioExercise(name?: string): boolean {
  if (!name) return false;
  const lower = name.toLowerCase().trim();
  return (
    lower.includes('500m row') ||
    lower.includes('250m ski erg') ||
    lower.includes('ski erg') ||
    (lower.includes('500m') && lower.includes('row')) ||
    (lower.includes('250m') && lower.includes('ski'))
  );
}

export function formatSetDuration(mins?: number, secs?: number): string {
  const m = mins || 0;
  const s = secs || 0;
  if (m === 0 && s === 0) return '0s';
  if (m > 0 && s > 0) return `${m}m ${s}s`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

export type ProgressionType = 'strength' | 'stamina';

export interface ExerciseSuggestion {
  id: string;
  type: ProgressionType;
  planEnvironment?: PlanEnvironment;
  title: string;
  rationale: string;
  targetDayId: string;
  targetDayName: string;
  replacesExerciseId: string;
  replacesExerciseName: string;
  newExercise: Exercise;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
  sessionId?: string;
  replacedExerciseBackup?: Exercise;
}

export type SwimFocusArea =
  | 'Breathing'
  | 'Body Position'
  | 'Catch & Pull'
  | '2-Beat Kick'
  | 'Pacing & Endurance';

export type SwimBreathingPattern = 'Every 2' | 'Every 3 (Bilateral)' | 'Every 4' | 'Mixed';

export interface SwimSession {
  id: string;
  date: string; // ISO string
  poolLengthMeters: number; // e.g. 25 or 50
  totalMinutes: number;
  continuousFrontCrawlMins: number; // Hero metric toward 30-min front crawl goal
  lengthsCompleted: number;
  totalDistanceMeters: number;
  frontCrawlOnly: boolean;
  breathingPattern: SwimBreathingPattern;
  effortRating: 1 | 2 | 3 | 4 | 5; // 1 = Effortless, 5 = Gasping
  focusArea: SwimFocusArea;
  notes?: string;
}

export interface SwimCoachingLesson {
  id: string;
  pillar: SwimFocusArea;
  title: string;
  channel: string;
  level: 'Foundation' | 'Core Technique' | 'Endurance';
  summary: string;
  keyCues: string[];
  poolDrill: string;
  youtubeUrl: string;
  youtubeVideoId: string;
}

export interface SwimStagePlan {
  stage: number;
  title: string;
  targetContinuousMins: number;
  goalSummary: string;
  warmUp: string;
  drillSet: string;
  mainSet: string;
  coolDown: string;
  recommendedLessonId: string;
}


