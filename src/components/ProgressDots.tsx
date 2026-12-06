import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/theme';

type Props = { current: number; total: number };

/** Onboarding'in üstündeki kesikli ilerleme çubuğu + "4 / 18" sayacı. */
export function ProgressDots({ current, total }: Props) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: total, now: current }}
      style={styles.wrap}
    >
      <Text style={styles.counter}>
        {current} / {total}
      </Text>
      <View style={styles.row}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.seg, i < current && styles.segOn]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  counter: {
    alignSelf: 'flex-end',
    fontSize: 15,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  row: { flexDirection: 'row', gap: 5 },
  seg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.surfaceMuted },
  segOn: { backgroundColor: colors.primary },
});
