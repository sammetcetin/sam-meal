import { StyleSheet, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react-native';
import { Button, OnboardingHeader, Screen } from '@/components';
import { calculateTargets } from '@/core/calories';
import { formatNumber as n } from '@/i18n/format';
import { completeProfile, useProfileStore } from '@/store/profile';
import { colors, font, radius, spacing } from '@/theme';

export default function TargetsStep() {
  const router = useRouter();
  const { t } = useTranslation();
  const draft = useProfileStore((s) => s.draft);
  const finishOnboarding = useProfileStore((s) => s.finishOnboarding);
  const profile = completeProfile(draft);
  const targets = profile ? calculateTargets(profile) : null;

  // Doğrudan bu adrese gelinirse (eksik profil) baştan başlat.
  if (!profile || !targets) return <Redirect href="/onboarding/hedef" />;
  const b = targets.breakdown;
  const sexConst = b.sexConstant < 0 ? `− ${Math.abs(b.sexConstant)}` : `+ ${b.sexConstant}`;

  return (
    <Screen footer={<Button
          title={t('onboarding.targets.cta')}
          onPress={() => {
            finishOnboarding();
            router.replace('/plan');
          }}
        />}>
      <OnboardingHeader step={6} title={t('onboarding.targets.title')} />

      <View style={styles.hero}>
        <Text style={font.number}>{n(targets.kcal)}</Text>
        <Text style={styles.kcalUnit}>{t('onboarding.targets.kcalUnit')}</Text>
        <Text style={styles.range}>
          {t('onboarding.targets.range', { min: n(targets.kcalRange[0]), max: n(targets.kcalRange[1]) })}
        </Text>
      </View>

      <View style={styles.macros}>
        <Macro label={t('onboarding.targets.protein')} grams={targets.proteinG} highlight />
        <Macro label={t('onboarding.targets.fat')} grams={targets.fatG} />
        <Macro label={t('onboarding.targets.carbs')} grams={targets.carbsG} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t('onboarding.targets.formulaTitle')}</Text>
        <Line
          title={t('onboarding.targets.bmr')}
          calc={t('onboarding.targets.bmrCalc', {
            weight: n(profile.weightKg, 1),
            height: n(profile.heightCm),
            age: profile.ageYears,
            sexConst,
            bmr: n(targets.bmr),
          })}
        />
        <Line
          title={t('onboarding.targets.tdee')}
          calc={t('onboarding.targets.tdeeCalc', {
            bmr: n(targets.bmr),
            factor: n(b.activityFactor, 3),
            activity: t(`onboarding.activity.short.${profile.activity}`),
            tdee: n(targets.tdee),
          })}
        />
        <Line
          title={t('onboarding.targets.goal')}
          calc={t('onboarding.targets.goalCalc', {
            tdee: n(targets.tdee),
            factor: n(b.goalFactor, 2),
            goal: t(`onboarding.goal.short.${profile.goal}`),
            kcal: n(targets.kcal),
          })}
        />
        {b.floorApplied ? <Note text={t('onboarding.targets.floorNote', { kcal: n(targets.kcal) })} /> : null}
        <Line
          title={t('onboarding.targets.protein')}
          calc={t('onboarding.targets.proteinCalc', {
            weight: n(b.proteinWeightKg, 1),
            perKg: n(b.proteinPerKg, 1),
            protein: n(targets.proteinG),
          })}
        />
        {b.proteinWeightKg !== profile.weightKg ? (
          <Note text={t('onboarding.targets.proteinAdjusted', { bmi: n(b.bmi, 1), weight: n(b.proteinWeightKg, 1) })} />
        ) : null}
        <Text style={styles.small}>{t('onboarding.targets.macroNote')}</Text>
      </View>

      <Text style={styles.disclaimer}>{t('onboarding.targets.disclaimer')}</Text>
    </Screen>
  );
}

function Macro({ label, grams, highlight }: { label: string; grams: number; highlight?: boolean }) {
  const { t } = useTranslation();
  return (
    <View style={[styles.macro, highlight && styles.macroHighlight]}>
      <Text style={[styles.macroValue, highlight && styles.macroValueHighlight]}>
        {t('onboarding.targets.grams', { value: n(grams) })}
      </Text>
      <Text style={[styles.macroLabel, highlight && styles.macroLabelHighlight]}>{label}</Text>
    </View>
  );
}

function Line({ title, calc }: { title: string; calc: string }) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineTitle}>{title}</Text>
      <Text style={styles.lineCalc}>{calc}</Text>
    </View>
  );
}

function Note({ text }: { text: string }) {
  return (
    <View style={styles.note}>
      <Info size={18} color={colors.info} />
      <Text style={styles.noteText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.xs, marginVertical: spacing.sm },
  kcalUnit: { ...font.bodyStrong, color: colors.textMuted },
  range: { ...font.caption, textAlign: 'center' },
  macros: { flexDirection: 'row', gap: spacing.sm },
  macro: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  macroHighlight: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  macroValue: { fontSize: 22, fontWeight: '800', color: colors.primaryDark },
  macroValueHighlight: { color: colors.textInverse },
  macroLabel: { ...font.caption },
  macroLabelHighlight: { color: colors.primarySoft },
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { ...font.heading },
  line: { gap: 2 },
  lineTitle: { ...font.caption, fontWeight: '700' },
  lineCalc: { ...font.body, fontVariant: ['tabular-nums'] },
  note: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  noteText: { ...font.caption, flex: 1, color: colors.text },
  small: { ...font.caption },
  disclaimer: { ...font.caption, textAlign: 'center' },
});
