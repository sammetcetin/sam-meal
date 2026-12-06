import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, NumberField, OnboardingHeader, OptionCard, Screen } from '@/components';
import { LIMITS, SEXES } from '@/core/calories';
import { useProfileStore } from '@/store/profile';
import { font, spacing } from '@/theme';

type BodyField = keyof typeof LIMITS;
const FIELDS: { field: BodyField; label: 'age' | 'height' | 'weight'; decimals: boolean }[] = [
  { field: 'ageYears', label: 'age', decimals: false },
  { field: 'heightCm', label: 'height', decimals: false },
  { field: 'weightKg', label: 'weight', decimals: true },
];

const inRange = (field: BodyField, v: number | undefined) =>
  v != null && v >= LIMITS[field][0] && v <= LIMITS[field][1];

export default function BodyStep() {
  const router = useRouter();
  const { t } = useTranslation();
  const draft = useProfileStore((s) => s.draft);
  const setSex = useProfileStore((s) => s.setSex);
  const setBody = useProfileStore((s) => s.setBody);

  const valid = !!draft.sex && FIELDS.every(({ field }) => inRange(field, draft[field]));

  return (
    <Screen
      footer={
        <Button title={t('common.continue')} disabled={!valid} onPress={() => router.push('/onboarding/aktivite')} />
      }
    >
      <OnboardingHeader step={2} title={t('onboarding.body.title')} subtitle={t('onboarding.body.subtitle')} />

      <Text style={styles.label}>{t('onboarding.body.sex')}</Text>
      <View style={styles.row} accessibilityRole="radiogroup">
        {SEXES.map((s) => (
          <View key={s} style={styles.half}>
            <OptionCard
              title={t(`onboarding.body.sexes.${s}`)}
              selected={draft.sex === s}
              onPress={() => setSex(s)}
            />
          </View>
        ))}
      </View>

      {FIELDS.map(({ field, label, decimals }) => (
        <NumberField
          key={field}
          label={t(`onboarding.body.${label}`)}
          unit={t(`onboarding.body.units.${label}`)}
          value={draft[field]}
          decimals={decimals}
          onChange={(v) => setBody({ [field]: v })}
          error={
            inRange(field, draft[field])
              ? undefined
              : t('onboarding.body.range', { min: LIMITS[field][0], max: LIMITS[field][1] })
          }
        />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { ...font.bodyStrong, marginTop: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
});
