import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';

import { Button, Card, EmptyState, InlineButton, Screen, SectionTitle, uiStyles } from '@/components/ui';
import { useGymRepository } from '@/hooks/useGymRepository';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import { colors, fonts } from '@/theme/tokens';
import type { RoutineSummary } from '@/types/domain';

export default function RoutinesScreen() {
  const repository = useGymRepository();
  const hydrateActiveSession = useWorkoutStore((state) => state.hydrateActiveSession);
  const isFocused = useIsFocused();
  const [routines, setRoutines] = useState<RoutineSummary[]>([]);

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    let mounted = true;

    const load = async () => {
      const nextRoutines = await repository.listRoutines();
      if (mounted) {
        setRoutines(nextRoutines);
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, [isFocused, repository]);

  const startRoutine = async (routineId: string) => {
    const sessionId = await repository.startSessionFromRoutine(routineId);
    hydrateActiveSession(sessionId);
    router.push('/workouts/active');
  };

  return (
    <Screen
      title="Routines"
      subtitle="Build your split, attach exercises, then launch into logging with one tap."
      action={<Button label="New" onPress={() => router.push('/routines/new')} />}>
      <SectionTitle title="Exercise library" action={<InlineButton label="Open" onPress={() => router.push('/exercises')} />} />
      {routines.length === 0 ? (
        <EmptyState
          title="No routines built"
          body="Create a push, pull, legs, upper/lower, or any split you want to reuse."
          action={<Button label="Create first routine" onPress={() => router.push('/routines/new')} />}
        />
      ) : (
        routines.map((routine) => (
          <Card key={routine.id}>
            <Text style={styles.cardTitle}>{routine.name}</Text>
            <Text style={styles.cardMeta}>{routine.exerciseCount} exercises</Text>
            <Text style={styles.cardBody}>
              Tap into the routine to tune order, rest, and rep targets before your next session.
            </Text>
            <View style={uiStyles.row}>
              <InlineButton label="Edit" onPress={() => router.push(`/routines/${routine.id}`)} />
              <InlineButton label="Start" onPress={() => startRoutine(routine.id)} />
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  cardMeta: {
    color: colors.info,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  cardBody: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
