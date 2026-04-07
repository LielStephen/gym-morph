import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radii, spacing } from '@/theme/tokens';

export function BarChart({
  data,
}: {
  data: { label: string; value: number }[];
}) {
  const max = Math.max(...data.map((item) => item.value), 1);

  return (
    <View style={styles.wrapper}>
      {data.map((item) => (
        <View key={item.label} style={styles.row}>
          <Text style={styles.label}>{item.label}</Text>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${(item.value / max) * 100}%` }]} />
          </View>
          <Text style={styles.value}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    width: 56,
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  barTrack: {
    flex: 1,
    backgroundColor: colors.panelAlt,
    borderRadius: radii.pill,
    height: 12,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: colors.info,
    borderRadius: radii.pill,
  },
  value: {
    minWidth: 22,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 12,
    textAlign: 'right',
  },
});
