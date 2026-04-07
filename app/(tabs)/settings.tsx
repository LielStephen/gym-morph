import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';

import { Button, Card, MetricRow, Screen, ToggleChips } from '@/components/ui';
import { useGymRepository } from '@/hooks/useGymRepository';
import { colors, fonts, spacing } from '@/theme/tokens';
import type { UserPreferences, WeightUnit } from '@/types/domain';

export default function SettingsScreen() {
  const repository = useGymRepository();
  const isFocused = useIsFocused();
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
      const nextPreferences = await repository.getPreferences();
      if (mounted) {
        setPreferences(nextPreferences);
      }
    };

    void load();
    return () => {
      mounted = false;
    };
  }, [isFocused, repository]);

  const updateUnit = async (value: WeightUnit) => {
    await repository.updateWeightUnit(value);
    setPreferences((current) => ({ ...current, weightUnit: value }));
  };

  const importPack = async () => {
    await repository.importStarterExercises();
    setPreferences((current) => ({ ...current, exerciseCatalogImported: true }));
  };

  return (
    <Screen title="Settings" subtitle="Keep the app lean, local, and tuned to your lifting preferences.">
      <Card>
        <Text style={styles.sectionTitle}>Weight unit</Text>
        <ToggleChips
          value={preferences.weightUnit}
          options={[
            { label: 'Kilograms', value: 'kg' },
            { label: 'Pounds', value: 'lb' },
          ]}
          onChange={updateUnit}
        />
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Library</Text>
        <MetricRow label="Starter pack" value={preferences.exerciseCatalogImported ? 'Imported' : 'Not imported'} />
        <View style={styles.actionStack}>
          <Button label="Open exercise library" onPress={() => router.push('/exercises')} variant="secondary" />
          <Button label="Import starter exercises" onPress={importPack} />
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>App mode</Text>
        <MetricRow label="Data" value="Offline-first SQLite" />
        <MetricRow label="Accounts" value="Disabled in MVP" />
        <MetricRow label="Backup" value="Manual upgrade later" />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  actionStack: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
