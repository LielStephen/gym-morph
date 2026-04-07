export type WeightUnit = 'kg' | 'lb';
export type ExerciseKind = 'strength' | 'cardio';
export type SessionStatus = 'active' | 'completed' | 'cancelled';
export type SetType = 'warmup' | 'straight' | 'cardio';

export interface UserPreferences {
  weightUnit: WeightUnit;
  hasCompletedOnboarding: boolean;
  exerciseCatalogImported: boolean;
}

export interface ExerciseMetricConfig {
  defaultWeightIncrementKg?: number;
  defaultDurationSec?: number;
  defaultDistanceMeters?: number;
}

export interface Exercise {
  id: string;
  name: string;
  category: string;
  kind: ExerciseKind;
  isCustom: boolean;
  defaultMetricConfig: ExerciseMetricConfig;
  createdAt: string;
}

export interface Routine {
  id: string;
  name: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoutineExercise {
  id: string;
  routineId: string;
  exerciseId: string;
  position: number;
  targetSetCount: number;
  targetRepRange: string;
  restSeconds: number;
  exerciseName: string;
  exerciseCategory: string;
  kind: ExerciseKind;
}

export interface WorkoutSession {
  id: string;
  routineId?: string | null;
  startedAt: string;
  endedAt?: string | null;
  status: SessionStatus;
  sessionNotes: string;
}

export interface SessionExercise {
  id: string;
  sessionId: string;
  exerciseId: string;
  position: number;
  kind: ExerciseKind;
  exerciseName: string;
  exerciseCategory: string;
  targetSetCount?: number | null;
  targetRepRange?: string | null;
  restSeconds?: number | null;
}

export interface SessionSet {
  id: string;
  sessionExerciseId: string;
  setType: SetType;
  reps?: number | null;
  weightKg?: number | null;
  durationSec?: number | null;
  distanceMeters?: number | null;
  calories?: number | null;
  note?: string | null;
  completedAt: string;
}

export interface ActiveSessionExercise extends SessionExercise {
  sets: SessionSet[];
}

export interface ActiveSession extends WorkoutSession {
  routineName?: string | null;
  exercises: ActiveSessionExercise[];
}

export interface RoutineSummary extends Routine {
  exerciseCount: number;
}

export interface SessionSummary extends WorkoutSession {
  routineName?: string | null;
  exerciseCount: number;
  totalSets: number;
  totalVolumeKg: number;
}

export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  heaviestWeightKg: number;
  bestEstimatedOneRepMaxKg: number;
  mostReps: number;
  repsWeightKg: number;
  achievedAt: string;
}

export interface VolumeHistoryPoint {
  date: string;
  totalVolumeKg: number;
  sessionCount: number;
}

export interface StreakSummary {
  currentStreakDays: number;
  totalSessions: number;
  sessionsThisWeek: number;
}

export interface DashboardSnapshot {
  activeSession: ActiveSession | null;
  recentSessions: SessionSummary[];
  routines: RoutineSummary[];
  streakSummary: StreakSummary;
  latestVolume: VolumeHistoryPoint[];
}

export interface CompletionOptions {
  weightUnit: WeightUnit;
  importStarterExercises: boolean;
}

export interface ExerciseDraft {
  name: string;
  category: string;
  kind: ExerciseKind;
}

export interface RoutineExerciseDraft {
  routineId: string;
  exerciseId: string;
  targetSetCount: number;
  targetRepRange: string;
  restSeconds: number;
}

export interface CardioSetDraft {
  sessionExerciseId: string;
  durationSec: number;
  distanceInput?: number;
  calories?: number;
  note?: string;
}
