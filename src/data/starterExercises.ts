import type { ExerciseDraft } from '@/types/domain';

export const starterExercises: ExerciseDraft[] = [
  { name: 'Barbell Back Squat', category: 'Legs', kind: 'strength' },
  { name: 'Romanian Deadlift', category: 'Posterior Chain', kind: 'strength' },
  { name: 'Barbell Bench Press', category: 'Chest', kind: 'strength' },
  { name: 'Incline Dumbbell Press', category: 'Chest', kind: 'strength' },
  { name: 'Overhead Press', category: 'Shoulders', kind: 'strength' },
  { name: 'Weighted Pull-Up', category: 'Back', kind: 'strength' },
  { name: 'Chest-Supported Row', category: 'Back', kind: 'strength' },
  { name: 'Barbell Hip Thrust', category: 'Glutes', kind: 'strength' },
  { name: 'Cable Lateral Raise', category: 'Shoulders', kind: 'strength' },
  { name: 'EZ-Bar Curl', category: 'Arms', kind: 'strength' },
  { name: 'Cable Triceps Pressdown', category: 'Arms', kind: 'strength' },
  { name: 'Treadmill Run', category: 'Cardio', kind: 'cardio' },
  { name: 'Incline Walk', category: 'Cardio', kind: 'cardio' },
  { name: 'Air Bike', category: 'Conditioning', kind: 'cardio' },
  { name: 'Row Erg', category: 'Conditioning', kind: 'cardio' },
];
