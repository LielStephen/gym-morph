import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';

import { Button, Card, EmptyState, InlineButton, Screen, SectionTitle } from '@/components/ui';
import { formatSessionDate, formatVolume, groupHistoryLabel } from '@/lib/format';
import { useGymRepository } from '@/hooks/useGymRepository';
import { colors, fonts, spacing } from '@/theme/tokens';
import type { SessionSummary, UserPreferences } from '@/types/domain';

export default function HistoryScreen() {
  const repository = useGymRepository();
  const isFocused = useIsFocused();
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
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
      const [nextSessions, nextPreferences] = await Promise.all([repository.listHistory(), repository.getPreferences()]);
      if (!mounted) {
        return;
      }
      setSessions(nextSessions);
      setPreferences(nextPreferences);
    };

    void load();
    return () => {
      mounted = false;
    };
  }, [isFocused, repository]);

  const deleteSession = async (sessionId: string) => {
    await repository.deleteSession(sessionId);
    setSessions((current) => current.filter((item) => item.id !== sessionId));
  };

  return (
    <Screen title="History" subtitle="Every finished session stays on-device with volume, set count, and routine context.">
      {sessions.length === 0 ? (
        <EmptyState title="No completed sessions" body="Finish a workout to start building your training log." />
      ) : (
        sessions.map((session, index) => {
          const currentLabel = groupHistoryLabel(session);
          const previousLabel = index > 0 ? groupHistoryLabel(sessions[index - 1]) : null;
          const showHeader = currentLabel !== previousLabel;

          return (
            <View key={session.id} style={styles.block}>
              {showHeader ? <SectionTitle title={currentLabel} /> : null}
              <Card>
                <Text style={styles.cardTitle}>{session.routineName || 'Free Session'}</Text>
                <Text style={styles.cardMeta}>
                  {formatSessionDate(session.startedAt)} • {session.exerciseCount} exercises • {session.totalSets} sets
                </Text>
                <Text style={styles.cardVolume}>{formatVolume(session.totalVolumeKg, preferences.weightUnit)} lifted</Text>
                <View style={styles.row}>
                  <InlineButton label="View summary" onPress={() => router.push(`/workouts/summary/${session.id}`)} />
                  <InlineButton label="Delete" onPress={() => deleteSession(session.id)} tone="danger" />
                </View>
              </Card>
            </View>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.sm,
  },
  cardTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 17,
  },
  cardMeta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
  },
  cardVolume: {
    color: colors.info,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
});
