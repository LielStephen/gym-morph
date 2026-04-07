import type { SQLiteDatabase } from 'expo-sqlite';

export async function initializeDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS user_preferences (
      id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
      weight_unit TEXT NOT NULL DEFAULT 'kg',
      has_completed_onboarding INTEGER NOT NULL DEFAULT 0,
      exercise_catalog_imported INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      kind TEXT NOT NULL,
      is_custom INTEGER NOT NULL DEFAULT 0,
      default_metric_config TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS routines (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS routine_exercises (
      id TEXT PRIMARY KEY NOT NULL,
      routine_id TEXT NOT NULL,
      exercise_id TEXT NOT NULL,
      position INTEGER NOT NULL,
      target_set_count INTEGER NOT NULL DEFAULT 3,
      target_rep_range TEXT NOT NULL DEFAULT '8-12',
      rest_seconds INTEGER NOT NULL DEFAULT 90,
      created_at TEXT NOT NULL,
      FOREIGN KEY (routine_id) REFERENCES routines(id) ON DELETE CASCADE,
      FOREIGN KEY (exercise_id) REFERENCES exercises(id)
    );

    CREATE TABLE IF NOT EXISTS workout_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      routine_id TEXT,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      status TEXT NOT NULL,
      session_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (routine_id) REFERENCES routines(id)
    );

    CREATE TABLE IF NOT EXISTS session_exercises (
      id TEXT PRIMARY KEY NOT NULL,
      session_id TEXT NOT NULL,
      exercise_id TEXT NOT NULL,
      position INTEGER NOT NULL,
      kind TEXT NOT NULL,
      target_set_count INTEGER,
      target_rep_range TEXT,
      rest_seconds INTEGER,
      created_at TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY (exercise_id) REFERENCES exercises(id)
    );

    CREATE TABLE IF NOT EXISTS session_sets (
      id TEXT PRIMARY KEY NOT NULL,
      session_exercise_id TEXT NOT NULL,
      set_type TEXT NOT NULL,
      reps REAL,
      weight_kg REAL,
      duration_sec INTEGER,
      distance_meters REAL,
      calories REAL,
      note TEXT,
      completed_at TEXT NOT NULL,
      FOREIGN KEY (session_exercise_id) REFERENCES session_exercises(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_routine_exercises_routine_id ON routine_exercises(routine_id);
    CREATE INDEX IF NOT EXISTS idx_session_exercises_session_id ON session_exercises(session_id);
    CREATE INDEX IF NOT EXISTS idx_session_sets_session_exercise_id ON session_sets(session_exercise_id);
    CREATE INDEX IF NOT EXISTS idx_workout_sessions_status ON workout_sessions(status);
  `);

  await db.runAsync(
    `
      INSERT INTO user_preferences (id, weight_unit, has_completed_onboarding, exercise_catalog_imported)
      VALUES (1, 'kg', 0, 0)
      ON CONFLICT(id) DO NOTHING;
    `,
  );
}
