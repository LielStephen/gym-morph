import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { router } from 'expo-router';

import { Button, Card, LabeledSwitch, Screen, ToggleChips } from '@/components/ui';
import { useGymRepository } from '@/hooks/useGymRepository';
import type { WeightUnit } from '@/types/domain';
import { colors, fonts, spacing } from '@/theme/tokens';

export default function OnboardingScreen() {
  const repository = useGymRepository();
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [importStarterExercises, setImportStarterExercises] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      const preferences = await repository.getPreferences();
      if (!mounted) {
        return;
      }

      if (preferences.hasCompletedOnboarding) {
        router.replace('/(tabs)');
        return;
      }

      setWeightUnit(preferences.weightUnit);
      setImportStarterExercises(!preferences.exerciseCatalogImported);
    };

    void load();

    return () => {
      mounted = false;
    };
  }, [repository]);

  const finishOnboarding = async () => {
    setLoading(true);
    await repository.completeOnboarding({
      weightUnit,
      importStarterExercises,
    });
    setLoading(false);
    router.replace('/(tabs)');
  };

  return (
    <Screen
      title="Gym Morph"
      subtitle="A lean offline training log built for routine-first lifting, quick cardio, and your own gym rhythm.">
      <Card>
        <Text style={styles.kicker}>Set your baseline</Text>
        <Text style={styles.sectionCopy}>Choose how plates show up and whether to preload a starter exercise pack.</Text>
      </Card>

      <Card>
        <Text style={styles.label}>Weight unit</Text>
        <ToggleChips
          value={weightUnit}
          options={[
            { label: 'Kilograms', value: 'kg' },
            { label: 'Pounds', value: 'lb' },
          ]}
          onChange={setWeightUnit}
        />
      </Card>

      <LabeledSwitch
        label="Import a starter pack with common strength and cardio exercises"
        value={importStarterExercises}
        onValueChange={setImportStarterExercises}
      />

      <Card>
        <View style={styles.featureList}>
          <Text style={styles.featureTitle}>MVP flow</Text>
          <Text style={styles.featureItem}>Routine-first workouts with quick-add when the plan changes.</Text>
          <Text style={styles.featureItem}>Warmups, straight sets, cardio entries, PRs, and local history.</Text>
          <Text style={styles.featureItem}>Offline-first by default. No account setup needed.</Text>
        </View>
      </Card>

      <Button label={loading ? 'Setting up...' : 'Enter Gym Morph'} onPress={finishOnboarding} disabled={loading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {
    color: colors.accent,
    fontFamily: fonts.display,
    fontSize: 26,
    letterSpacing: 0.6,
  },
  sectionCopy: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  featureList: {
    gap: spacing.sm,
  },
  featureTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  featureItem: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
});
