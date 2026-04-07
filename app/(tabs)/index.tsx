import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';

import { LineChart } from '@/components/charts/LineChart';
import { Button, Card, EmptyState, InlineButton, Screen, SectionTitle, StatCard, uiStyles } from '@/components/ui';
import { formatElapsedFromNow, formatSessionDate, formatVolume } from '@/lib/format';
import { useGymRepository } from '@/hooks/useGymRepository';
import { useWorkoutStore } from '@/store/useWorkoutStore';
import { colors, fonts, spacing } from '@/theme/tokens';
import type { DashboardSnapshot, UserPreferences } from '@/types/domain';

const emptySnapshot: DashboardSnapshot = {
  activeSession: null,
  recentSessions: [],
  routines: [],
  streakSummary: {
    currentStreakDays: 0,
    totalSessions: 0,
    sessionsThisWeek: 0,
  },
  latestVolume: [],
};

export default function HomeScreen() {
  const repository = useGymRepository();
  const hydrateActiveSession = useWorkoutStore((state) => state.hydrateActiveSession);
  const isFocused = useIsFocused();
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(emptySnapshot);
  const [preferences, setPreferences] = useState<UserPreferences>({
    weightUnit: 'kg',
    hasCompletedOnboarding: false,
    exerciseCatalogImported: false,
  });

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    let mounted = true;

    const load = async () => {
      const [nextSnapshot, nextPreferences] = await Promise.all([
        repository.getDashboardSnapshot(),
        repository.getPreferences(),
      ]);

      if (!mounted) {
        return;
      }

      hydrateActiveSession(nextSnapshot.activeSession?.id ?? null);
      setSnapshot(nextSnapshot);
      setPreferences(nextPreferences);
    };

    void load();

    return () => {
      mounted = false;
    };
  }, [hydrateActiveSession, isFocused, repository]);

  const startRoutine = async (routineId?: string) => {
    const sessionId = await repository.startSessionFromRoutine(routineId ?? null);
    hydrateActiveSession(sessionId);
    router.push('/workouts/active');
  };

  return (
    <Screen
      title="Today"
      subtitle="Track strength, cardio, and routines without leaving your phone buried under the chalk bag.">
      <View style={uiStyles.wrapRow}>
        <StatCard label="Current streak" value={`${snapshot.streakSummary.currentStreakDays}`} note="days in a row" />
        <StatCard label="This week" value={`${snapshot.streakSummary.sessionsThisWeek}`} note="sessions" />
        <StatCard label="All sessions" value={`${snapshot.streakSummary.totalSessions}`} note="saved locally" />
      </View>

      {snapshot.activeSession ? (
        <Card style={styles.heroCard}>
          <Text style={styles.heroEyebrow}>Active workout</Text>
          <Text style={styles.heroTitle}>{snapshot.activeSession.routineName || 'Free Session'}</Text>
          <Text style={styles.heroBody}>
            Started {formatElapsedFromNow(snapshot.activeSession.startedAt)} with {snapshot.activeSession.exercises.length} exercises queued.
          </Text>
          <Button label="Resume workout" onPress={() => router.push('/workouts/active')} />
        </Card>
      ) : (
        <Card style={styles.heroCard}>
          <Text style={styles.heroEyebrow}>Ready to train</Text>
          <Text style={styles.heroTitle}>Routine first, quick pivot later.</Text>
          <Text style={styles.heroBody}>
            Start from a saved routine for the cleanest logging flow, or open a blank session and add lifts on the fly.
          </Text>
          <View style={uiStyles.row}>
            <View style={styles.flex}>
              <Button label="Quick session" onPress={() => startRoutine()} />
            </View>
            <View style={styles.flex}>
              <Button label="Browse routines" onPress={() => router.push('/(tabs)/routines')} variant="secondary" />
            </View>
          </View>
        </Card>
      )}

      <Card>
        <SectionTitle title="Volume trend" />
        <LineChart
          data={snapshot.latestVolume.map((point) => ({
            label: formatSessionDate(point.date),
            value: point.totalVolumeKg,
          }))}
        />
      </Card>

      <SectionTitle
        title="Routine deck"
        action={<InlineButton label="View all" onPress={() => router.push('/(tabs)/routines')} />}
      />
      {snapshot.routines.length === 0 ? (
        <EmptyState
          title="No routines yet"
          body="Create your first split, then launch straight into logging from the home screen."
          action={<Button label="Create routine" onPress={() => router.push('/routines/new')} />}
        />
      ) : (
        snapshot.routines.map((routine) => (
          <Card key={routine.id}>
            <Text style={styles.cardTitle}>{routine.name}</Text>
            <Text style={styles.cardMeta}>{routine.exerciseCount} exercises ready</Text>
            <View style={uiStyles.row}>
              <InlineButton label="Open" onPress={() => router.push(`/routines/${routine.id}`)} />
              <InlineButton label="Start" onPress={() => startRoutine(routine.id)} />
            </View>
          </Card>
        ))
      )}

      <SectionTitle
        title="Recent sessions"
        action={<InlineButton label="History" onPress={() => router.push('/(tabs)/history')} />}
      />
      {snapshot.recentSessions.length === 0 ? (
        <EmptyState title="Nothing logged yet" body="Your completed workouts, volume, and PRs will show up here." />
      ) : (
        snapshot.recentSessions.map((session) => (
          <Card key={session.id}>
            <Text style={styles.cardTitle}>{session.routineName || 'Free Session'}</Text>
            <Text style={styles.cardMeta}>
              {formatSessionDate(session.startedAt)} • {session.exerciseCount} exercises • {session.totalSets} sets
            </Text>
            <Text style={styles.cardAccent}>{formatVolume(session.totalVolumeKg, preferences.weightUnit)} total volume</Text>
            <InlineButton label="Open summary" onPress={() => router.push(`/workouts/summary/${session.id}`)} />
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: colors.bgElevated,
  },
  heroEyebrow: {
    color: colors.accent,
    fontFamily: fonts.medium,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  heroTitle: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 30,
  },
  heroBody: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
  cardTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  cardMeta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
  },
  cardAccent: {
    color: colors.info,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  flex: {
    flex: 1,
  },
});
