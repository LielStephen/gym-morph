import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';

import { Button, Card, EmptyState, InlineButton, InputField, Screen, SectionTitle, uiStyles } from '@/components/ui';
import { useGymRepository } from '@/hooks/useGymRepository';
import { colors, fonts, spacing } from '@/theme/tokens';
import type { RoutineExercise } from '@/types/domain';

interface ExerciseDraftState {
  targetSetCount: string;
  targetRepRange: string;
  restSeconds: string;
}

export default function RoutineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const repository = useGymRepository();
  const isFocused = useIsFocused();
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [exercises, setExercises] = useState<RoutineExercise[]>([]);
  const [exerciseDrafts, setExerciseDrafts] = useState<Record<string, ExerciseDraftState>>({});

  useEffect(() => {
    if (!isFocused || !id) {
      return;
    }

    let mounted = true;
    const load = async () => {
      const routine = await repository.getRoutineById(id);
      if (!mounted || !routine) {
        return;
      }

      setName(routine.routine.name);
      setNotes(routine.routine.notes);
      setExercises(routine.exercises);
      setExerciseDrafts(
        routine.exercises.reduce<Record<string, ExerciseDraftState>>((accumulator, exercise) => {
          accumulator[exercise.id] = {
            targetSetCount: String(exercise.targetSetCount),
            targetRepRange: exercise.targetRepRange,
            restSeconds: String(exercise.restSeconds),
          };
          return accumulator;
        }, {}),
      );
    };

    void load();

    return () => {
      mounted = false;
    };
  }, [id, isFocused, repository]);

  const saveRoutineMeta = async () => {
    if (!id || !name.trim()) {
      return;
    }

    await repository.updateRoutine({ id, name, notes });
  };

  const saveExerciseTargets = async (exerciseId: string) => {
    const draft = exerciseDrafts[exerciseId];
    if (!id || !draft) {
      return;
    }

    await repository.updateRoutineExercise({
      id: exerciseId,
      routineId: id,
      targetSetCount: Number(draft.targetSetCount) || 3,
      targetRepRange: draft.targetRepRange || '8-12',
      restSeconds: Number(draft.restSeconds) || 90,
    });
  };

  const removeExercise = async (exerciseId: string) => {
    if (!id) {
      return;
    }
    await repository.removeRoutineExercise(exerciseId, id);
    const refreshed = await repository.getRoutineById(id);
    if (refreshed) {
      setExercises(refreshed.exercises);
    }
  };

  const moveExercise = async (exerciseId: string, direction: 'up' | 'down') => {
    if (!id) {
      return;
    }
    await repository.moveRoutineExercise(id, exerciseId, direction);
    const refreshed = await repository.getRoutineById(id);
    if (refreshed) {
      setExercises(refreshed.exercises);
    }
  };

  const deleteRoutine = async () => {
    if (!id) {
      return;
    }
    await repository.deleteRoutine(id);
    router.replace('/(tabs)/routines');
  };

  return (
    <Screen title="Routine Detail" subtitle="Tune the exercise order, targets, and rest so workout logging stays fast once the session begins.">
      <Card>
        <InputField label="Routine name" value={name} onChangeText={setName} placeholder="Upper Strength" />
        <InputField
          label="Notes"
          value={notes}
          onChangeText={setNotes}
          placeholder="How hard should this day feel?"
          multiline
        />
        <Button label="Save routine details" onPress={saveRoutineMeta} disabled={!name.trim()} />
      </Card>

      <SectionTitle
        title="Exercises"
        action={<InlineButton label="Add from library" onPress={() => router.push({ pathname: '/exercises', params: { routineId: id } })} />}
      />

      {exercises.length === 0 ? (
        <EmptyState
          title="Routine is empty"
          body="Pull in exercises from the library, then set your rep targets and rest periods."
          action={<Button label="Open library" onPress={() => router.push({ pathname: '/exercises', params: { routineId: id } })} />}
        />
      ) : (
        exercises.map((exercise, index) => (
          <Card key={exercise.id}>
            <Text style={styles.exerciseName}>{exercise.exerciseName}</Text>
            <Text style={styles.exerciseMeta}>
              #{index + 1} • {exercise.kind} • {exercise.exerciseCategory}
            </Text>

            <View style={styles.row}>
              <View style={styles.flex}>
                <InputField
                  label="Sets"
                  value={exerciseDrafts[exercise.id]?.targetSetCount ?? ''}
                  onChangeText={(value) =>
                    setExerciseDrafts((current) => ({
                      ...current,
                      [exercise.id]: { ...current[exercise.id], targetSetCount: value },
                    }))
                  }
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.flex}>
                <InputField
                  label="Rep target"
                  value={exerciseDrafts[exercise.id]?.targetRepRange ?? ''}
                  onChangeText={(value) =>
                    setExerciseDrafts((current) => ({
                      ...current,
                      [exercise.id]: { ...current[exercise.id], targetRepRange: value },
                    }))
                  }
                />
              </View>
            </View>

            <InputField
              label="Rest seconds"
              value={exerciseDrafts[exercise.id]?.restSeconds ?? ''}
              onChangeText={(value) =>
                setExerciseDrafts((current) => ({
                  ...current,
                  [exercise.id]: { ...current[exercise.id], restSeconds: value },
                }))
              }
              keyboardType="numeric"
            />

            <View style={uiStyles.row}>
              <InlineButton label="Save targets" onPress={() => saveExerciseTargets(exercise.id)} />
              <InlineButton label="Move up" onPress={() => moveExercise(exercise.id, 'up')} />
              <InlineButton label="Move down" onPress={() => moveExercise(exercise.id, 'down')} />
              <InlineButton label="Remove" onPress={() => removeExercise(exercise.id)} tone="danger" />
            </View>
          </Card>
        ))
      )}

      <Button label="Delete routine" onPress={deleteRoutine} variant="danger" />
      <Button label="Back to routines" onPress={() => router.back()} variant="ghost" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  exerciseName: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 17,
  },
  exerciseMeta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
