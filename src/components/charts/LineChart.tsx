import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { colors, fonts, radii, spacing } from '@/theme/tokens';

export function LineChart({
  data,
  height = 140,
}: {
  data: { label: string; value: number }[];
  height?: number;
}) {
  const width = 280;

  const { path, fillPath, max } = useMemo(() => {
    if (data.length === 0) {
      return { path: '', fillPath: '', max: 0 };
    }

    const maxValue = Math.max(...data.map((item) => item.value), 1);
    const minValue = Math.min(...data.map((item) => item.value), 0);
    const spread = Math.max(maxValue - minValue, 1);

    const points = data.map((item, index) => {
      const x = data.length === 1 ? width / 2 : (index / (data.length - 1)) * width;
      const y = height - ((item.value - minValue) / spread) * (height - 20) - 10;
      return { x, y };
    });

    const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
    const fill = `${line} L ${width} ${height} L 0 ${height} Z`;

    return {
      path: line,
      fillPath: fill,
      max: maxValue,
    };
  }, [data, height]);

  if (data.length === 0) {
    return (
      <View style={[styles.emptyChart, { height }]}>
        <Text style={styles.emptyLabel}>Finish a session to see volume trend</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.accent} stopOpacity="0.35" />
            <Stop offset="1" stopColor={colors.accent} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} rx={radii.md} fill={colors.panelAlt} />
        <Path d={fillPath} fill="url(#fill)" />
        <Path d={path} stroke={colors.accent} strokeWidth={4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
      <View style={styles.axisRow}>
        {data.map((point) => (
          <Text key={point.label} style={styles.axisLabel}>
            {point.label}
          </Text>
        ))}
      </View>
      <Text style={styles.maxLabel}>Peak {Math.round(max)} kg volume</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  axisLabel: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 11,
  },
  maxLabel: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  emptyChart: {
    borderRadius: radii.md,
    backgroundColor: colors.panelAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  emptyLabel: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    textAlign: 'center',
  },
});
