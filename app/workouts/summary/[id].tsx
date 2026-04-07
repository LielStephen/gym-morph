import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';

import { Button, Card, EmptyState, MetricRow, Screen } from '@/components/ui';
import { formatDateTime, formatVolume } from '@/lib/format';
import { useGymRepository } from '@/hooks/useGymRepository';
import { colors, fonts, spacing } from '@/theme/tokens';
import type { SessionSummary, UserPreferences } from '@/types/domain';

export default function WorkoutSummaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const repository = useGymRepository();
  const isFocused = useIsFocused();
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>({
    weightUnit: 'kg',
    hasCompletedOnboarding: false,
    exerciseCatalogImported: false,
  });

  useEffect(() => {
    if (!isFocused || !id) {
      return;
    }

    let mounted = true;
    const load = async () => {
      const [nextSummary, nextPreferences] = await Promise.all([
        repository.getSessionSummary(id),
        repository.getPreferences(),
      ]);

      if (!mounted) {
        return;
      }

      setSummary(nextSummary);
      setPreferences(nextPreferences);
    };

    void load();
    return () => {
      mounted = false;
    };
  }, [id, isFocused, repository]);

  if (!summary) {
    return (
      <Screen title="Workout Summary" subtitle="That session could not be loaded.">
        <EmptyState title="Session not found" body="It may have been deleted or is still being written to the local database." />
        <Button label="Back home" onPress={() => router.replace('/(tabs)')} />
      </Screen>
    );
  }

  return (
    <Screen title="Workout Summary" subtitle={`${summary.routineName || 'Free Session'} • ${formatDateTime(summary.startedAt)}`}>
      <Card>
        <Text style={styles.title}>Saved locally</Text>
        <MetricRow label="Exercises" value={`${summary.exerciseCount}`} />
        <MetricRow label="Total sets" value={`${summary.totalSets}`} />
        <MetricRow label="Volume" value={formatVolume(summary.totalVolumeKg, preferences.weightUnit)} />
        <MetricRow label="Status" value={summary.status} />
      </Card>

      <Card>
        <Text style={styles.title}>Session notes</Text>
        <Text style={styles.body}>{summary.sessionNotes || 'No session notes saved for this workout.'}</Text>
      </Card>

      <Button label="Back home" onPress={() => router.replace('/(tabs)')} />
      <Button label="Open history" onPress={() => router.replace('/(tabs)/history')} variant="secondary" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  body: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
});
