import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Screen } from '@/components';
import { calculateTargets } from '@/core/calories';
import { formatNumber as n } from '@/i18n/format';
import { completeProfile, useProfileStore } from '@/store/profile';
import { colors, font, radius, spacing } from '@/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const draft = useProfileStore((s) => s.draft);
  const prefs = useProfileStore((s) => s.prefs);
  const profile = completeProfile(draft);
  const targets = profile ? calculateTargets(profile) : null;

  return (
    <Screen
      footer={
        <Button
          variant="secondary"
          title={t('profile.recalculate')}
          onPress={() => router.push('/onboarding/hedef')}
        />
      }
    >
      <Text style={font.title}>{t('tabs.profile')}</Text>
      {profile && targets ? (
        <View style={styles.card}>
          <Row label={t('profile.dailyKcal')} value={`${n(targets.kcal)} kcal`} />
          <Row label={t('onboarding.targets.protein')} value={`${n(targets.proteinG)} g`} />
          <Row label={t('profile.goal')} value={t(`onboarding.goal.options.${profile.goal}.title`)} />
          <Row label={t('profile.activity')} value={t(`onboarding.activity.options.${profile.activity}.title`)} />
          <Row
            label={t('profile.eating')}
            value={[
              t(`onboarding.diet.options.${prefs.eating ?? 'hepsi'}.title`),
              prefs.halal ? t('onboarding.diet.halal.title') : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          />
          <Row
            label={t('profile.allergens')}
            value={
              prefs.allergens.length
                ? prefs.allergens.map((a) => t(`labels.allergen.${a}`)).join(', ')
                : t('onboarding.allergy.none')
            }
          />
          <Row
            label={t('profile.body')}
            value={t('profile.bodyValue', {
              age: profile.ageYears,
              height: n(profile.heightCm),
              weight: n(profile.weightKg, 1),
            })}
          />
        </View>
      ) : (
        <Text style={font.body}>{t('profile.empty')}</Text>
      )}
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.lg,
    gap: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  label: { ...font.body, color: colors.textMuted },
  value: { ...font.bodyStrong, flexShrink: 1, textAlign: 'right' },
});
