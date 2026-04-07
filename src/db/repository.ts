import type { SQLiteDatabase } from 'expo-sqlite';

import { starterExercises } from '@/data/starterExercises';
import { createId } from '@/lib/id';
import { toKg } from '@/lib/units';
import {
  buildPersonalRecords,
  buildStreakSummary,
  buildVolumeHistory,
  type StrengthSetForAnalytics,
  type VolumeEntry,
} from '@/services/analytics';
import type {
  ActiveSession,
  ActiveSessionExercise,
  CardioSetDraft,
  CompletionOptions,
  DashboardSnapshot,
  Exercise,
  ExerciseDraft,
  PersonalRecord,
  Routine,
  RoutineExercise,
  RoutineExerciseDraft,
  RoutineSummary,
  SessionExercise,
  SessionSet,
  SessionSummary,
  UserPreferences,
  VolumeHistoryPoint,
  WeightUnit,
} from '@/types/domain';

interface ExerciseRow {
  id: string;
  name: string;
  category: string;
  kind: 'strength' | 'cardio';
  is_custom: number;
  default_metric_config: string;
  created_at: string;
}

interface PreferenceRow {
  weight_unit: WeightUnit;
  has_completed_onboarding: number;
  exercise_catalog_imported: number;
}

interface SessionExerciseRow extends SessionExercise {}

function mapExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    kind: row.kind,
    isCustom: Boolean(row.is_custom),
    defaultMetricConfig: JSON.parse(row.default_metric_config),
    createdAt: row.created_at,
  };
}

function mapPreferences(row?: PreferenceRow | null): UserPreferences {
  return {
    weightUnit: row?.weight_unit ?? 'kg',
    hasCompletedOnboarding: Boolean(row?.has_completed_onboarding),
    exerciseCatalogImported: Boolean(row?.exercise_catalog_imported),
  };
}

function nowIso() {
  return new Date().toISOString();
}

export function createGymRepository(db: SQLiteDatabase) {
  return {
    async getPreferences(): Promise<UserPreferences> {
      const row = await db.getFirstAsync<PreferenceRow>('SELECT * FROM user_preferences WHERE id = 1');
      return mapPreferences(row);
    },

    async completeOnboarding(options: CompletionOptions) {
      await db.runAsync(
        `
          UPDATE user_preferences
          SET weight_unit = ?, has_completed_onboarding = 1, exercise_catalog_imported = ?
          WHERE id = 1
        `,
        options.weightUnit,
        options.importStarterExercises ? 1 : 0,
      );

      if (options.importStarterExercises) {
        await this.importStarterExercises();
      }
    },

    async updateWeightUnit(weightUnit: WeightUnit) {
      await db.runAsync('UPDATE user_preferences SET weight_unit = ? WHERE id = 1', weightUnit);
    },

    async importStarterExercises() {
      const timestamp = nowIso();
      for (const exercise of starterExercises) {
        const exists = await db.getFirstAsync<{ id: string }>(
          'SELECT id FROM exercises WHERE name = ? AND is_custom = 0 LIMIT 1',
          exercise.name,
        );

        if (exists) {
          continue;
        }

        await db.runAsync(
          `
            INSERT INTO exercises (id, name, category, kind, is_custom, default_metric_config, created_at)
            VALUES (?, ?, ?, ?, 0, ?, ?)
          `,
          createId('exercise'),
          exercise.name,
          exercise.category,
          exercise.kind,
          JSON.stringify(
            exercise.kind === 'strength'
              ? { defaultWeightIncrementKg: 2.5 }
              : { defaultDurationSec: 900, defaultDistanceMeters: 1000 },
          ),
          timestamp,
        );
      }
    },

    async listExercises(): Promise<Exercise[]> {
      const rows = await db.getAllAsync<ExerciseRow>('SELECT * FROM exercises ORDER BY is_custom DESC, name ASC');
      return rows.map(mapExercise);
    },

    async createCustomExercise(draft: ExerciseDraft) {
      const id = createId('exercise');
      const timestamp = nowIso();

      await db.runAsync(
        `
          INSERT INTO exercises (id, name, category, kind, is_custom, default_metric_config, created_at)
          VALUES (?, ?, ?, ?, 1, ?, ?)
        `,
        id,
        draft.name.trim(),
        draft.category.trim(),
        draft.kind,
        JSON.stringify(draft.kind === 'strength' ? { defaultWeightIncrementKg: 2.5 } : { defaultDurationSec: 900 }),
        timestamp,
      );

      return id;
    },

    async listRoutines(): Promise<RoutineSummary[]> {
      return db.getAllAsync<RoutineSummary>(
        `
          SELECT
            routines.*,
            COUNT(routine_exercises.id) AS exerciseCount
          FROM routines
          LEFT JOIN routine_exercises ON routine_exercises.routine_id = routines.id
          GROUP BY routines.id
          ORDER BY routines.updated_at DESC
        `,
      );
    },

    async createRoutine(input: { name: string; notes?: string }) {
      const id = createId('routine');
      const timestamp = nowIso();

      await db.runAsync(
        `
          INSERT INTO routines (id, name, notes, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?)
        `,
        id,
        input.name.trim(),
        input.notes?.trim() ?? '',
        timestamp,
        timestamp,
      );

      return id;
    },

    async getRoutineById(id: string): Promise<{ routine: Routine; exercises: RoutineExercise[] } | null> {
      const routine = await db.getFirstAsync<Routine>(
        `
          SELECT
            id,
            name,
            notes,
            created_at AS createdAt,
            updated_at AS updatedAt
          FROM routines
          WHERE id = ?
        `,
        id,
      );

      if (!routine) {
        return null;
      }

      const exercises = await db.getAllAsync<RoutineExercise>(
        `
          SELECT
            routine_exercises.id,
            routine_exercises.routine_id AS routineId,
            routine_exercises.exercise_id AS exerciseId,
            routine_exercises.position,
            routine_exercises.target_set_count AS targetSetCount,
            routine_exercises.target_rep_range AS targetRepRange,
            routine_exercises.rest_seconds AS restSeconds,
            exercises.name AS exerciseName,
            exercises.category AS exerciseCategory,
            exercises.kind
          FROM routine_exercises
          INNER JOIN exercises ON exercises.id = routine_exercises.exercise_id
          WHERE routine_exercises.routine_id = ?
          ORDER BY routine_exercises.position ASC
        `,
        id,
      );

      return { routine, exercises };
    },

    async updateRoutine(input: { id: string; name: string; notes: string }) {
      await db.runAsync(
        `
          UPDATE routines
          SET name = ?, notes = ?, updated_at = ?
          WHERE id = ?
        `,
        input.name.trim(),
        input.notes.trim(),
        nowIso(),
        input.id,
      );
    },

    async addExerciseToRoutine(draft: RoutineExerciseDraft) {
      const row = await db.getFirstAsync<{ maxPosition: number | null }>(
        'SELECT MAX(position) AS maxPosition FROM routine_exercises WHERE routine_id = ?',
        draft.routineId,
      );
      const nextPosition = (row?.maxPosition ?? -1) + 1;

      await db.runAsync(
        `
          INSERT INTO routine_exercises (
            id, routine_id, exercise_id, position, target_set_count, target_rep_range, rest_seconds, created_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        createId('routine_exercise'),
        draft.routineId,
        draft.exerciseId,
        nextPosition,
        draft.targetSetCount,
        draft.targetRepRange,
        draft.restSeconds,
        nowIso(),
      );

      await db.runAsync('UPDATE routines SET updated_at = ? WHERE id = ?', nowIso(), draft.routineId);
    },

    async updateRoutineExercise(input: {
      id: string;
      targetSetCount: number;
      targetRepRange: string;
      restSeconds: number;
      routineId: string;
    }) {
      await db.runAsync(
        `
          UPDATE routine_exercises
          SET target_set_count = ?, target_rep_range = ?, rest_seconds = ?
          WHERE id = ?
        `,
        input.targetSetCount,
        input.targetRepRange,
        input.restSeconds,
        input.id,
      );

      await db.runAsync('UPDATE routines SET updated_at = ? WHERE id = ?', nowIso(), input.routineId);
    },

    async removeRoutineExercise(id: string, routineId: string) {
      await db.runAsync('DELETE FROM routine_exercises WHERE id = ?', id);
      const rows = await db.getAllAsync<{ id: string }>(
        'SELECT id FROM routine_exercises WHERE routine_id = ? ORDER BY position ASC',
        routineId,
      );

      for (const [index, row] of rows.entries()) {
        await db.runAsync('UPDATE routine_exercises SET position = ? WHERE id = ?', index, row.id);
      }
    },

    async moveRoutineExercise(routineId: string, itemId: string, direction: 'up' | 'down') {
      const rows = await db.getAllAsync<{ id: string; position: number }>(
        'SELECT id, position FROM routine_exercises WHERE routine_id = ? ORDER BY position ASC',
        routineId,
      );
      const index = rows.findIndex((row) => row.id === itemId);
      if (index === -1) {
        return;
      }

      const swapIndex = direction === 'up' ? index - 1 : index + 1;
      if (swapIndex < 0 || swapIndex >= rows.length) {
        return;
      }

      const current = rows[index];
      const target = rows[swapIndex];
      await db.runAsync('UPDATE routine_exercises SET position = ? WHERE id = ?', target.position, current.id);
      await db.runAsync('UPDATE routine_exercises SET position = ? WHERE id = ?', current.position, target.id);
      await db.runAsync('UPDATE routines SET updated_at = ? WHERE id = ?', nowIso(), routineId);
    },

    async deleteRoutine(id: string) {
      await db.runAsync('DELETE FROM routines WHERE id = ?', id);
    },

    async resumeActiveSession(): Promise<ActiveSession | null> {
      const session = await db.getFirstAsync<{
        id: string;
        routineId?: string | null;
        startedAt: string;
        endedAt?: string | null;
        status: 'active';
        sessionNotes: string;
        routineName?: string | null;
      }>(
        `
          SELECT
            workout_sessions.id,
            workout_sessions.routine_id AS routineId,
            workout_sessions.started_at AS startedAt,
            workout_sessions.ended_at AS endedAt,
            workout_sessions.status,
            workout_sessions.session_notes AS sessionNotes,
            routines.name AS routineName
          FROM workout_sessions
          LEFT JOIN routines ON routines.id = workout_sessions.routine_id
          WHERE workout_sessions.status = 'active'
          ORDER BY workout_sessions.started_at DESC
          LIMIT 1
        `,
      );

      if (!session) {
        return null;
      }

      const exercises = await db.getAllAsync<SessionExerciseRow>(
        `
          SELECT
            session_exercises.id,
            session_exercises.session_id AS sessionId,
            session_exercises.exercise_id AS exerciseId,
            session_exercises.position,
            session_exercises.kind,
            session_exercises.target_set_count AS targetSetCount,
            session_exercises.target_rep_range AS targetRepRange,
            session_exercises.rest_seconds AS restSeconds,
            exercises.name AS exerciseName,
            exercises.category AS exerciseCategory
          FROM session_exercises
          INNER JOIN exercises ON exercises.id = session_exercises.exercise_id
          WHERE session_exercises.session_id = ?
          ORDER BY session_exercises.position ASC
        `,
        session.id,
      );

      const sets = await db.getAllAsync<{
        id: string;
        sessionExerciseId: string;
        setType: 'warmup' | 'straight' | 'cardio';
        reps?: number | null;
        weightKg?: number | null;
        durationSec?: number | null;
        distanceMeters?: number | null;
        calories?: number | null;
        note?: string | null;
        completedAt: string;
      }>(
        `
          SELECT
            id,
            session_exercise_id AS sessionExerciseId,
            set_type AS setType,
            reps,
            weight_kg AS weightKg,
            duration_sec AS durationSec,
            distance_meters AS distanceMeters,
            calories,
            note,
            completed_at AS completedAt
          FROM session_sets
          WHERE session_exercise_id IN (
            SELECT id FROM session_exercises WHERE session_id = ?
          )
          ORDER BY completed_at ASC
        `,
        session.id,
      );

      const setsByExercise = new Map<string, SessionSet[]>();
      for (const set of sets) {
        const bucket = setsByExercise.get(set.sessionExerciseId) ?? [];
        bucket.push(set);
        setsByExercise.set(set.sessionExerciseId, bucket);
      }

      const activeExercises: ActiveSessionExercise[] = exercises.map((exercise) => ({
        ...exercise,
        sets: setsByExercise.get(exercise.id) ?? [],
      }));

      return {
        ...session,
        exercises: activeExercises,
      };
    },

    async startSessionFromRoutine(routineId?: string | null) {
      const existing = await this.resumeActiveSession();
      if (existing) {
        return existing.id;
      }

      const sessionId = createId('session');
      const timestamp = nowIso();

      await db.runAsync(
        `
          INSERT INTO workout_sessions (id, routine_id, started_at, ended_at, status, session_notes, created_at)
          VALUES (?, ?, ?, NULL, 'active', '', ?)
        `,
        sessionId,
        routineId ?? null,
        timestamp,
        timestamp,
      );

      if (routineId) {
        const routineExercises = await db.getAllAsync<{
          exerciseId: string;
          position: number;
          targetSetCount: number;
          targetRepRange: string;
          restSeconds: number;
        }>(
          `
            SELECT
              exercise_id AS exerciseId,
              position,
              target_set_count AS targetSetCount,
              target_rep_range AS targetRepRange,
              rest_seconds AS restSeconds
            FROM routine_exercises
            WHERE routine_id = ?
            ORDER BY position ASC
          `,
          routineId,
        );

        for (const exercise of routineExercises) {
          const kindRow = await db.getFirstAsync<{ kind: 'strength' | 'cardio' }>(
            'SELECT kind FROM exercises WHERE id = ?',
            exercise.exerciseId,
          );

          await db.runAsync(
            `
              INSERT INTO session_exercises (
                id, session_id, exercise_id, position, kind, target_set_count, target_rep_range, rest_seconds, created_at
              )
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            createId('session_exercise'),
            sessionId,
            exercise.exerciseId,
            exercise.position,
            kindRow?.kind ?? 'strength',
            exercise.targetSetCount,
            exercise.targetRepRange,
            exercise.restSeconds,
            timestamp,
          );
        }
      }

      return sessionId;
    },

    async addSessionExercise(sessionId: string, exerciseId: string) {
      const positionRow = await db.getFirstAsync<{ maxPosition: number | null }>(
        'SELECT MAX(position) AS maxPosition FROM session_exercises WHERE session_id = ?',
        sessionId,
      );
      const exercise = await db.getFirstAsync<{ kind: 'strength' | 'cardio' }>(
        'SELECT kind FROM exercises WHERE id = ?',
        exerciseId,
      );

      await db.runAsync(
        `
          INSERT INTO session_exercises (
            id, session_id, exercise_id, position, kind, target_set_count, target_rep_range, rest_seconds, created_at
          )
          VALUES (?, ?, ?, ?, ?, NULL, NULL, 90, ?)
        `,
        createId('session_exercise'),
        sessionId,
        exerciseId,
        (positionRow?.maxPosition ?? -1) + 1,
        exercise?.kind ?? 'strength',
        nowIso(),
      );
    },

    async saveStrengthSet(input: {
      sessionExerciseId: string;
      setType: 'warmup' | 'straight';
      reps: number;
      weightInput: number;
      weightUnit: WeightUnit;
      note?: string;
    }) {
      await db.runAsync(
        `
          INSERT INTO session_sets (
            id, session_exercise_id, set_type, reps, weight_kg, duration_sec, distance_meters, calories, note, completed_at
          )
          VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL, ?, ?)
        `,
        createId('set'),
        input.sessionExerciseId,
        input.setType,
        input.reps,
        toKg(input.weightInput, input.weightUnit),
        input.note?.trim() ?? '',
        nowIso(),
      );
    },

    async saveCardioSet(input: CardioSetDraft) {
      await db.runAsync(
        `
          INSERT INTO session_sets (
            id, session_exercise_id, set_type, reps, weight_kg, duration_sec, distance_meters, calories, note, completed_at
          )
          VALUES (?, ?, 'cardio', NULL, NULL, ?, ?, ?, ?, ?)
        `,
        createId('set'),
        input.sessionExerciseId,
        input.durationSec,
        input.distanceInput ? input.distanceInput * 1000 : null,
        input.calories ?? null,
        input.note?.trim() ?? '',
        nowIso(),
      );
    },

    async completeSession(sessionId: string, sessionNotes = '') {
      await db.runAsync(
        `
          UPDATE workout_sessions
          SET status = 'completed', ended_at = ?, session_notes = ?
          WHERE id = ?
        `,
        nowIso(),
        sessionNotes.trim(),
        sessionId,
      );
    },

    async deleteSession(sessionId: string) {
      await db.runAsync('DELETE FROM workout_sessions WHERE id = ?', sessionId);
    },

    async getSessionSummary(sessionId: string): Promise<SessionSummary | null> {
      return db.getFirstAsync<SessionSummary>(
        `
          SELECT
            workout_sessions.id,
            workout_sessions.routine_id AS routineId,
            workout_sessions.started_at AS startedAt,
            workout_sessions.ended_at AS endedAt,
            workout_sessions.status,
            workout_sessions.session_notes AS sessionNotes,
            routines.name AS routineName,
            COUNT(DISTINCT session_exercises.id) AS exerciseCount,
            COUNT(session_sets.id) AS totalSets,
            COALESCE(SUM(COALESCE(session_sets.weight_kg, 0) * COALESCE(session_sets.reps, 0)), 0) AS totalVolumeKg
          FROM workout_sessions
          LEFT JOIN routines ON routines.id = workout_sessions.routine_id
          LEFT JOIN session_exercises ON session_exercises.session_id = workout_sessions.id
          LEFT JOIN session_sets ON session_sets.session_exercise_id = session_exercises.id
          WHERE workout_sessions.id = ?
          GROUP BY workout_sessions.id
        `,
        sessionId,
      );
    },

    async listHistory(): Promise<SessionSummary[]> {
      return db.getAllAsync<SessionSummary>(
        `
          SELECT
            workout_sessions.id,
            workout_sessions.routine_id AS routineId,
            workout_sessions.started_at AS startedAt,
            workout_sessions.ended_at AS endedAt,
            workout_sessions.status,
            workout_sessions.session_notes AS sessionNotes,
            routines.name AS routineName,
            COUNT(DISTINCT session_exercises.id) AS exerciseCount,
            COUNT(session_sets.id) AS totalSets,
            COALESCE(SUM(COALESCE(session_sets.weight_kg, 0) * COALESCE(session_sets.reps, 0)), 0) AS totalVolumeKg
          FROM workout_sessions
          LEFT JOIN routines ON routines.id = workout_sessions.routine_id
          LEFT JOIN session_exercises ON session_exercises.session_id = workout_sessions.id
          LEFT JOIN session_sets ON session_sets.session_exercise_id = session_exercises.id
          WHERE workout_sessions.status = 'completed'
          GROUP BY workout_sessions.id
          ORDER BY workout_sessions.started_at DESC
        `,
      );
    },

    async getPersonalRecords(): Promise<PersonalRecord[]> {
      const sets = await db.getAllAsync<StrengthSetForAnalytics>(
        `
          SELECT
            session_exercises.exercise_id AS exerciseId,
            exercises.name AS exerciseName,
            session_sets.completed_at AS completedAt,
            CAST(session_sets.reps AS INTEGER) AS reps,
            session_sets.weight_kg AS weightKg
          FROM session_sets
          INNER JOIN session_exercises ON session_exercises.id = session_sets.session_exercise_id
          INNER JOIN workout_sessions ON workout_sessions.id = session_exercises.session_id
          INNER JOIN exercises ON exercises.id = session_exercises.exercise_id
          WHERE workout_sessions.status = 'completed'
            AND session_sets.set_type != 'cardio'
            AND session_sets.reps IS NOT NULL
            AND session_sets.weight_kg IS NOT NULL
        `,
      );
      return buildPersonalRecords(sets);
    },

    async getVolumeHistory(limit = 8): Promise<VolumeHistoryPoint[]> {
      const entries = await db.getAllAsync<VolumeEntry>(
        `
          SELECT
            workout_sessions.started_at AS completedAt,
            COALESCE(session_sets.weight_kg, 0) * COALESCE(session_sets.reps, 0) AS volumeKg
          FROM session_sets
          INNER JOIN session_exercises ON session_exercises.id = session_sets.session_exercise_id
          INNER JOIN workout_sessions ON workout_sessions.id = session_exercises.session_id
          WHERE workout_sessions.status = 'completed'
            AND session_sets.set_type != 'cardio'
        `,
      );

      return buildVolumeHistory(entries).slice(-limit);
    },

    async getDashboardSnapshot(): Promise<DashboardSnapshot> {
      const [activeSession, recentSessions, routines, latestVolume] = await Promise.all([
        this.resumeActiveSession(),
        this.listHistory(),
        this.listRoutines(),
        this.getVolumeHistory(6),
      ]);

      return {
        activeSession,
        recentSessions: recentSessions.slice(0, 4),
        routines: routines.slice(0, 4),
        streakSummary: buildStreakSummary(recentSessions),
        latestVolume,
      };
    },
  };
}
