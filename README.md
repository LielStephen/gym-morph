# Gym Morph

Gym Morph is an Android-first, offline-first mobile gym tracker built with Expo React Native and TypeScript.

The app is designed around a practical logging flow:

- create reusable workout routines
- launch a workout from a routine or start a free session
- log strength sets and cardio entries during the session
- track rest time locally
- review history, volume trends, streaks, and personal records

## MVP Scope

Current MVP features:

- first-launch onboarding with weight unit selection and starter exercise import
- local SQLite persistence with no account or cloud dependency
- routine builder with ordered exercises, target set counts, rep ranges, and rest periods
- built-in exercise catalog plus custom exercises
- active workout logging for:
  - strength sets with warmup and working-set modes
  - cardio entries with duration, distance, calories, and notes
- session history and workout summaries
- local PR calculations:
  - heaviest weight
  - estimated 1RM
  - rep PR at weight
- lightweight analytics:
  - volume trend
  - session cadence
  - streak summary

Out of scope for this version:

- authentication
- cloud sync
- notifications
- export / backup
- advanced lifting constructs like supersets, dropsets, AMRAP, and tempo programming

## Tech Stack

- Expo SDK 54
- React Native 0.81
- Expo Router
- TypeScript
- Expo SQLite
- Zustand
- Vitest

## Project Structure

```text
app/
  _layout.tsx                 App shell, database provider, router stack
  onboarding.tsx              First-run setup
  exercises.tsx               Exercise library and custom exercise creation
  routines/                   Routine creation and editing
  workouts/                   Active workout and workout summary
  (tabs)/                     Home, routines, history, progress, settings

src/
  components/                 Shared UI and lightweight charts
  data/                       Seeded starter exercise catalog
  db/                         SQLite schema and repository layer
  hooks/                      Repository and timer hooks
  lib/                        Formatting, IDs, unit conversion helpers
  services/                   Analytics calculations and tests
  store/                      Local workout timer/session UI state
  theme/                      Design tokens
  types/                      Domain models
```

## Data Model

The app uses SQLite as the source of truth with these primary entities:

- `user_preferences`
- `exercises`
- `routines`
- `routine_exercises`
- `workout_sessions`
- `session_exercises`
- `session_sets`

Stored weight values are normalized to kilograms internally. The UI converts to `kg` or `lb` based on user preference.

## Local Development

### Requirements

- Node.js
- npm
- Android Studio with Android SDK configured
- an Android emulator or a physical Android device with USB debugging enabled

### Install

```bash
npm install
```

### Run

```bash
npm run android
```

Useful alternatives:

```bash
npm start
npm run web
```

## Validation

Type checking:

```bash
npm run typecheck
```

Unit tests:

```bash
npm test
```

Android bundle export smoke test:

```bash
npx expo export --platform android
```

## Engineering Notes

- The repository layer in [`src/db/repository.ts`](./src/db/repository.ts) contains the app’s domain operations, including routine creation, session lifecycle, set logging, and analytics queries.
- SQLite schema bootstrap lives in [`src/db/migrations.ts`](./src/db/migrations.ts).
- Analytics logic is kept separate in [`src/services/analytics.ts`](./src/services/analytics.ts) and covered by unit tests in [`src/services/analytics.test.ts`](./src/services/analytics.test.ts).
- UI state for the active rest timer is isolated in [`src/store/useWorkoutStore.ts`](./src/store/useWorkoutStore.ts).

## Current Status

Implemented and verified in this workspace:

- `npm run typecheck`
- `npm test`
- `npx expo export --platform android`

## Next Engineering Steps

If this moves beyond MVP, the next technically sound additions are:

1. edit/delete logged sets inside an active workout and past session
2. session backup/export and import
3. background-safe rest timer notifications
4. optional user accounts and sync
5. richer exercise programming and analytics
