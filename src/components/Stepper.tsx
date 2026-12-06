import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';

type Props = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label?: string;
};

/** "2–5 yaş çocuk  1  [− | +]" satırındaki sayaç. */
export function Stepper({ value, onChange, min = 0, max = 20, label }: Props) {
  const canDec = value > min;
  const canInc = value < max;
  return (
    <View style={styles.row}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Text style={styles.value}>{value}</Text>
      <View style={styles.pill}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="azalt"
          disabled={!canDec}
          onPress={() => onChange(value - 1)}
          style={styles.btn}
        >
          <Minus size={20} color={canDec ? colors.text : colors.border} />
        </Pressable>
        <View style={styles.divider} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="artır"
          disabled={!canInc}
          onPress={() => onChange(value + 1)}
          style={styles.btn}
        >
          <Plus size={20} color={canInc ? colors.text : colors.border} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  label: { flex: 1, fontSize: 17, color: colors.text },
  value: { fontSize: 20, fontWeight: '700', color: colors.primaryDark, minWidth: 20, textAlign: 'right' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
  },
  btn: { paddingVertical: spacing.sm + 2, paddingHorizontal: spacing.lg + 2 },
  divider: { width: 1, height: 22, backgroundColor: colors.border },
});
