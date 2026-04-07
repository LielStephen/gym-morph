import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';

import { Button, Card, EmptyState, InputField, Screen, ToggleChips } from '@/components/ui';
import { useGymRepository } from '@/hooks/useGymRepository';
import { colors, fonts } from '@/theme/tokens';
import type { Exercise, ExerciseKind } from '@/types/domain';

export default function ExerciseLibraryScreen() {
  const { routineId, sessionId } = useLocalSearchParams<{ routineId?: string; sessionId?: string }>();
  const repository = useGymRepository();
  const isFocused = useIsFocused();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [filter, setFilter] = useState<'all' | ExerciseKind>('all');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [kind, setKind] = useState<ExerciseKind>('strength');

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    let mounted = true;
    const load = async () => {
      const nextExercises = await repository.listExercises();
      if (mounted) {
        setExercises(nextExercises);
      }
    };

    void load();
    return () => {
      mounted = false;
    };
  }, [isFocused, repository]);

  const filteredExercises = useMemo(() => {
    return exercises.filter((exercise) => (filter === 'all' ? true : exercise.kind === filter));
  }, [exercises, filter]);

  const addExercise = async (exerciseId: string) => {
    if (routineId) {
      await repository.addExerciseToRoutine({
        routineId,
        exerciseId,
        targetSetCount: 3,
        targetRepRange: '8-12',
        restSeconds: 90,
      });
      router.back();
      return;
    }

    if (sessionId) {
      await repository.addSessionExercise(sessionId, exerciseId);
      router.back();
    }
  };

  const createCustomExercise = async () => {
    if (!name.trim() || !category.trim()) {
      return;
    }

    const newId = await repository.createCustomExercise({ name, category, kind });
    setName('');
    setCategory('');
    const nextExercises = await repository.listExercises();
    setExercises(nextExercises);

    if (routineId || sessionId) {
      await addExercise(newId);
    }
  };

  const subtitle = routineId
    ? 'Tap any movement below to add it to the current routine.'
    : sessionId
      ? 'Tap any movement below to add it straight into the active workout.'
      : 'Browse the starter pack, filter by training mode, and add custom movements for your own setup.';

  return (
    <Screen title="Exercise Library" subtitle={subtitle}>
      <Card>
        <Text style={styles.sectionTitle}>Filter</Text>
        <ToggleChips
          value={filter}
          options={[
            { label: 'All', value: 'all' },
            { label: 'Strength', value: 'strength' },
            { label: 'Cardio', value: 'cardio' },
          ]}
          onChange={setFilter}
        />
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Create custom exercise</Text>
        <InputField label="Name" value={name} onChangeText={setName} placeholder="Paused Bench Press" />
        <InputField label="Category" value={category} onChangeText={setCategory} placeholder="Chest / Power" />
        <ToggleChips
          value={kind}
          options={[
            { label: 'Strength', value: 'strength' },
            { label: 'Cardio', value: 'cardio' },
          ]}
          onChange={setKind}
        />
        <Button label="Save custom exercise" onPress={createCustomExercise} disabled={!name.trim() || !category.trim()} />
      </Card>

      {filteredExercises.length === 0 ? (
        <EmptyState title="No exercises yet" body="Import the starter pack or create your own movement above." />
      ) : (
        filteredExercises.map((exercise) => (
          <Card key={exercise.id}>
            <Text style={styles.exerciseName}>{exercise.name}</Text>
            <Text style={styles.exerciseMeta}>
              {exercise.kind} • {exercise.category} • {exercise.isCustom ? 'custom' : 'starter'}
            </Text>
            {(routineId || sessionId) ? (
              <Button label="Add this exercise" onPress={() => addExercise(exercise.id)} />
            ) : null}
          </Card>
        ))
      )}

      <Button label="Back" onPress={() => router.back()} variant="ghost" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  exerciseName: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  exerciseMeta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
  },
});
