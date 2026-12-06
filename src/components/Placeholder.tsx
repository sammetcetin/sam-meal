import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from './Screen';
import { formatUpper } from '@/i18n/format';
import { colors, font, radius, spacing } from '@/theme';

/** Henüz yapılmamış sekmeler için geçici ekran. */
export function Placeholder({ title, text }: { title: string; text: string }) {
  const { t } = useTranslation();
  return (
    <Screen>
      <Text style={font.title}>{title}</Text>
      <View style={styles.card}>
        <Text style={styles.soon}>{formatUpper(t('placeholder.comingSoon'))}</Text>
        <Text style={font.body}>{text}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.xl,
    gap: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  soon: { ...font.caption, color: colors.primary, fontWeight: '700' },
});
