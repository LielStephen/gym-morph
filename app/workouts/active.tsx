import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';

import { Button, Card, EmptyState, InputField, Screen, ToggleChips, uiStyles } from '@/components/ui';
import { describeCardio, formatDateTime, formatDuration } from '@/lib/format';
import { formatWeight, parseOptionalNumber } from '@/lib/units';
import { useGymRepository } from '@/hooks/useGymRepository';
import { useRestTimer } from '@/hooks/useRestTimer';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import { colors, fonts, spacing } from '@/theme/tokens';
import type { ActiveSession, ActiveSessionExercise, SessionSet, UserPreferences } from '@/types/domain';

function WorkoutExerciseCard({
  exercise,
  weightUnit,
  onSaveStrength,
  onSaveCardio,
}: {
  exercise: ActiveSessionExercise;
  weightUnit: UserPreferences['weightUnit'];
  onSaveStrength: (payload: {
    sessionExerciseId: string;
    setType: 'warmup' | 'straight';
    reps: number;
    weightInput: number;
    note?: string;
  }) => Promise<void>;
  onSaveCardio: (payload: {
    sessionExerciseId: string;
    durationSec: number;
    distanceInput?: number;
    calories?: number;
    note?: string;
  }) => Promise<void>;
}) {
  const [setType, setSetType] = useState<'warmup' | 'straight'>('straight');
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [durationSec, setDurationSec] = useState('');
  const [distance, setDistance] = useState('');
  const [calories, setCalories] = useState('');
  const [note, setNote] = useState('');

  const saveStrength = async () => {
    const nextReps = Number(reps);
    const nextWeight = Number(weight);
    if (!nextReps || !Number.isFinite(nextWeight)) {
      return;
    }

    await onSaveStrength({
      sessionExerciseId: exercise.id,
      setType,
      reps: nextReps,
      weightInput: nextWeight,
      note,
    });

    setReps('');
    setWeight('');
    setNote('');
    setSetType('straight');
  };

  const saveCardio = async () => {
    const seconds = Number(durationSec);
    if (!seconds) {
      return;
    }

    await onSaveCardio({
      sessionExerciseId: exercise.id,
      durationSec: seconds,
      distanceInput: parseOptionalNumber(distance),
      calories: parseOptionalNumber(calories),
      note,
    });

    setDurationSec('');
    setDistance('');
    setCalories('');
    setNote('');
  };

  return (
    <Card>
      <Text style={styles.exerciseName}>{exercise.exerciseName}</Text>
      <Text style={styles.exerciseMeta}>
        {exercise.kind} • target {exercise.targetSetCount || 0} sets • rest {exercise.restSeconds || 90}s
      </Text>

      {exercise.sets.length > 0 ? (
        <View style={styles.setList}>
          {exercise.sets.map((set, index) => (
            <View key={set.id} style={styles.setRow}>
              <Text style={styles.setLabel}>Set {index + 1}</Text>
              <Text style={styles.setValue}>{renderSetText(set, weightUnit)}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.noSets}>No sets logged yet.</Text>
      )}

      {exercise.kind === 'strength' ? (
        <>
          <ToggleChips
            value={setType}
            options={[
              { label: 'Working', value: 'straight' },
              { label: 'Warmup', value: 'warmup' },
            ]}
            onChange={setSetType}
          />
          <View style={styles.formRow}>
            <View style={styles.flex}>
              <InputField label="Reps" value={reps} onChangeText={setReps} keyboardType="numeric" />
            </View>
            <View style={styles.flex}>
              <InputField
                label={`Weight (${weightUnit})`}
                value={weight}
                onChangeText={setWeight}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          <InputField label="Note" value={note} onChangeText={setNote} placeholder="Paused, tempo, RPE..." />
          <Button label="Log strength set" onPress={saveStrength} />
        </>
      ) : (
        <>
          <View style={styles.formRow}>
            <View style={styles.flex}>
              <InputField label="Duration (sec)" value={durationSec} onChangeText={setDurationSec} keyboardType="numeric" />
            </View>
            <View style={styles.flex}>
              <InputField label="Distance (km)" value={distance} onChangeText={setDistance} keyboardType="decimal-pad" />
            </View>
          </View>
          <InputField label="Calories (optional)" value={calories} onChangeText={setCalories} keyboardType="numeric" />
          <InputField label="Note" value={note} onChangeText={setNote} placeholder="Intervals, zone, pace..." />
          <Button label="Log cardio entry" onPress={saveCardio} />
        </>
      )}
    </Card>
  );
}

function renderSetText(set: SessionSet, weightUnit: UserPreferences['weightUnit']) {
  if (set.setType === 'cardio') {
    return describeCardio(set.distanceMeters, set.durationSec);
  }

  return `${set.setType === 'warmup' ? 'Warmup' : 'Working'} • ${set.reps} reps @ ${formatWeight(set.weightKg ?? 0, weightUnit, 1)}`;
}

export default function ActiveWorkoutScreen() {
  const repository = useGymRepository();
  const isFocused = useIsFocused();
  const hydrateActiveSession = useWorkoutStore((state) => state.hydrateActiveSession);
  const startTimer = useWorkoutStore((state) => state.startTimer);
  const stopTimer = useWorkoutStore((state) => state.stopTimer);
  const timer = useRestTimer();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>({
    weightUnit: 'kg',
    hasCompletedOnboarding: false,
    exerciseCatalogImported: false,
  });
  const [sessionNotes, setSessionNotes] = useState('');

  const load = async () => {
    const [activeSession, nextPreferences] = await Promise.all([repository.resumeActiveSession(), repository.getPreferences()]);
    hydrateActiveSession(activeSession?.id ?? null);
    setSession(activeSession);
    setPreferences(nextPreferences);
    setSessionNotes(activeSession?.sessionNotes ?? '');
  };

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    void load();
  }, [hydrateActiveSession, isFocused, repository]);

  const saveStrengthSet = async (payload: {
    sessionExerciseId: string;
    setType: 'warmup' | 'straight';
    reps: number;
    weightInput: number;
    note?: string;
  }) => {
    await repository.saveStrengthSet({
      ...payload,
      weightUnit: preferences.weightUnit,
    });
    const restSeconds = session?.exercises.find((exercise) => exercise.id === payload.sessionExerciseId)?.restSeconds ?? 90;
    startTimer(restSeconds);
    await load();
  };

  const saveCardioSet = async (payload: {
    sessionExerciseId: string;
    durationSec: number;
    distanceInput?: number;
    calories?: number;
    note?: string;
  }) => {
    await repository.saveCardioSet(payload);
    await load();
  };

  const finishWorkout = async () => {
    if (!session) {
      return;
    }

    await repository.completeSession(session.id, sessionNotes);
    stopTimer();
    hydrateActiveSession(null);
    router.replace(`/workouts/summary/${session.id}`);
  };

  if (!session) {
    return (
      <Screen title="Active Workout" subtitle="No active session is open right now.">
        <EmptyState title="Nothing to resume" body="Start a routine or quick session from the home screen to begin logging." />
        <Button label="Back home" onPress={() => router.replace('/(tabs)')} />
      </Screen>
    );
  }

  return (
    <Screen title="Active Workout" subtitle={`${session.routineName || 'Free Session'} • started ${formatDateTime(session.startedAt)}`}>
      {timer.isActive ? (
        <Card style={styles.timerCard}>
          <Text style={styles.timerLabel}>Rest timer</Text>
          <Text style={styles.timerValue}>{formatDuration(timer.remainingSec)}</Text>
          <Button label="Stop timer" onPress={stopTimer} variant="secondary" />
        </Card>
      ) : null}

      <Card>
        <Text style={styles.sectionTitle}>Session flow</Text>
        <Text style={styles.sectionBody}>
          Log sets below, then finish when the workout is done. Need to pivot? Use quick add to pull another movement in.
        </Text>
        <View style={uiStyles.row}>
          <View style={styles.flex}>
            <Button label="Quick add exercise" onPress={() => router.push({ pathname: '/exercises', params: { sessionId: session.id } })} />
          </View>
          <View style={styles.flex}>
            <Button label="Finish workout" onPress={finishWorkout} variant="secondary" />
          </View>
        </View>
      </Card>

      {session.exercises.length === 0 ? (
        <EmptyState
          title="This session is empty"
          body="Add a lift or cardio movement, then log sets right away."
          action={<Button label="Add exercise" onPress={() => router.push({ pathname: '/exercises', params: { sessionId: session.id } })} />}
        />
      ) : (
        session.exercises.map((exercise) => (
          <WorkoutExerciseCard
            key={exercise.id}
            exercise={exercise}
            weightUnit={preferences.weightUnit}
            onSaveStrength={saveStrengthSet}
            onSaveCardio={saveCardioSet}
          />
        ))
      )}

      <Card>
        <InputField
          label="Session notes"
          value={sessionNotes}
          onChangeText={setSessionNotes}
          placeholder="How the workout felt, what to change next time, or cues to remember."
          multiline
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  timerCard: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  timerLabel: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  timerValue: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 44,
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  sectionBody: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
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
  setList: {
    gap: spacing.xs,
  },
  setRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  setLabel: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
  },
  setValue: {
    flex: 1,
    textAlign: 'right',
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  noSets: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
  },
  formRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
