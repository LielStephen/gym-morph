import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { router } from 'expo-router';

import { useGymRepository } from '@/hooks/useGymRepository';
import { colors } from '@/theme/tokens';

export default function IndexScreen() {
  const repository = useGymRepository();

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      const preferences = await repository.getPreferences();
      if (!mounted) {
        return;
      }

      router.replace(preferences.hasCompletedOnboarding ? '/(tabs)' : '/onboarding');
    };

    void load();

    return () => {
      mounted = false;
    };
  }, [repository]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={colors.accent} size="large" />
    </View>
  );
}
