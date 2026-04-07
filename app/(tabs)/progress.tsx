import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useIsFocused } from '@react-navigation/native';

import { BarChart } from '@/components/charts/BarChart';
import { LineChart } from '@/components/charts/LineChart';
import { Card, EmptyState, MetricRow, Screen, SectionTitle, StatCard, uiStyles } from '@/components/ui';
import { formatSessionDate, formatVolume } from '@/lib/format';
import { formatWeight } from '@/lib/units';
import { useGymRepository } from '@/hooks/useGymRepository';
import { buildStreakSummary } from '@/services/analytics';
import { colors, fonts } from '@/theme/tokens';
import type { PersonalRecord, SessionSummary, UserPreferences, VolumeHistoryPoint } from '@/types/domain';

export default function ProgressScreen() {
  const repository = useGymRepository();
  const isFocused = useIsFocused();
  const [preferences, setPreferences] = useState<UserPreferences>({
    weightUnit: 'kg',
    hasCompletedOnboarding: false,
    exerciseCatalogImported: false,
  });
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [history, setHistory] = useState<SessionSummary[]>([]);
  const [volumeHistory, setVolumeHistory] = useState<VolumeHistoryPoint[]>([]);

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    let mounted = true;
    const load = async () => {
      const [nextRecords, nextHistory, nextVolume, nextPreferences] = await Promise.all([
        repository.getPersonalRecords(),
        repository.listHistory(),
        repository.getVolumeHistory(6),
        repository.getPreferences(),
      ]);

      if (!mounted) {
        return;
      }

      setRecords(nextRecords);
      setHistory(nextHistory);
      setVolumeHistory(nextVolume);
      setPreferences(nextPreferences);
    };

    void load();
    return () => {
      mounted = false;
    };
  }, [isFocused, repository]);

  const streakSummary = useMemo(() => buildStreakSummary(history), [history]);

  const weeklyBars = useMemo(() => {
    return volumeHistory.map((point) => ({
      label: formatSessionDate(point.date).split(',')[0],
      value: point.sessionCount,
    }));
  }, [volumeHistory]);

  return (
    <Screen title="Progress" subtitle="PRs, training volume, and session rhythm pulled straight from your local workout history.">
      <View style={uiStyles.wrapRow}>
        <StatCard label="Streak" value={`${streakSummary.currentStreakDays}`} note="days" />
        <StatCard label="Sessions" value={`${streakSummary.totalSessions}`} note="total" />
        <StatCard label="This week" value={`${streakSummary.sessionsThisWeek}`} note="logged" />
      </View>

      <Card>
        <SectionTitle title="Volume trend" />
        <LineChart
          data={volumeHistory.map((point) => ({
            label: formatSessionDate(point.date).split(',')[0],
            value: point.totalVolumeKg,
          }))}
        />
      </Card>

      <Card>
        <SectionTitle title="Session cadence" />
        {weeklyBars.length === 0 ? <EmptyState title="No cadence yet" body="Complete a few sessions to spot your rhythm." /> : <BarChart data={weeklyBars} />}
      </Card>

      <SectionTitle title="Top PRs" />
      {records.length === 0 ? (
        <EmptyState title="No PR data yet" body="Strength records appear after you log weighted sets." />
      ) : (
        records.slice(0, 6).map((record) => (
          <Card key={record.exerciseId}>
            <Text style={styles.cardTitle}>{record.exerciseName}</Text>
            <MetricRow label="Heaviest lift" value={formatWeight(record.heaviestWeightKg, preferences.weightUnit, 1)} />
            <MetricRow
              label="Estimated 1RM"
              value={formatWeight(record.bestEstimatedOneRepMaxKg, preferences.weightUnit, 1)}
            />
            <MetricRow label="Rep PR" value={`${record.mostReps} reps @ ${formatWeight(record.repsWeightKg, preferences.weightUnit, 1)}`} />
          </Card>
        ))
      )}

      <Card>
        <SectionTitle title="Latest volume snapshot" />
        {volumeHistory.length === 0 ? (
          <Text style={styles.body}>Your last few strength sessions will appear here once you log some barbell work.</Text>
        ) : (
          volumeHistory.map((point) => (
            <MetricRow
              key={point.date}
              label={formatSessionDate(point.date)}
              value={`${formatVolume(point.totalVolumeKg, preferences.weightUnit)} across ${point.sessionCount} session${point.sessionCount === 1 ? '' : 's'}`}
            />
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 17,
  },
  body: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
});
