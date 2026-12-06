import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';

type Props = {
  title: string;
  description?: string;
  icon?: ReactNode;
  selected: boolean;
  onPress: () => void;
  /** 'radio' tek seçim, 'check' çoklu seçim gibi görünür */
  indicator?: 'radio' | 'check' | 'none';
};

/** Onboarding'deki "Hedefin ne?", "Ne kadar aktifsin?" gibi listelerin satırı. */
export function OptionCard({ title, description, icon, selected, onPress, indicator = 'radio' }: Props) {
  return (
    <Pressable
      accessibilityRole={indicator === 'check' ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.card, selected && styles.cardSelected]}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <View style={styles.texts}>
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
      {indicator !== 'none' && (
        <View style={[styles.indicator, selected && styles.indicatorOn]}>
          {selected && <Check size={16} color={colors.textInverse} strokeWidth={3} />}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 18, fontWeight: '600', color: colors.text },
  description: { fontSize: 15, color: colors.textMuted },
  indicator: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicatorOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
