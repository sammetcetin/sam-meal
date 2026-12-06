import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft } from 'lucide-react-native';
import { ProgressDots } from './ProgressDots';
import { colors, font, spacing } from '@/theme';

/** Kısa onboarding'in adım sayısı: hedef, beden, aktivite, beslenme, alerjiler, sonuç. */
export const ONBOARDING_STEPS = 6;

type Props = { step: number; total?: number; title: string; subtitle?: string };

/** Onboarding adımlarının üstü: geri tuşu, ilerleme çubuğu, soru başlığı. */
export function OnboardingHeader({ step, total = ONBOARDING_STEPS, title, subtitle }: Props) {
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          hitSlop={12}
          onPress={() => router.back()}
          style={styles.back}
        >
          <ChevronLeft size={26} color={colors.text} />
        </Pressable>
        <View style={styles.progress}>
          <ProgressDots current={step} total={total} />
        </View>
      </View>
      <Text style={font.title} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md, marginBottom: spacing.sm },
  top: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  back: { paddingBottom: 0, marginLeft: -6 },
  progress: { flex: 1 },
  subtitle: { ...font.body, color: colors.textMuted },
});
