import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react-native';
import { Button, Chip, OnboardingHeader, Screen } from '@/components';
import { ALLERGENS } from '@/data/types';
import { useProfileStore } from '@/store/profile';
import { colors, font, spacing } from '@/theme';

export default function AllergyStep() {
  const router = useRouter();
  const { t } = useTranslation();
  const allergens = useProfileStore((s) => s.prefs.allergens);
  const toggle = useProfileStore((s) => s.toggleAllergen);
  const clear = useProfileStore((s) => s.clearAllergens);

  return (
    <Screen
      footer={<Button title={t('common.continue')} onPress={() => router.push('/onboarding/hedefler')} />}
    >
      <OnboardingHeader step={5} title={t('onboarding.allergy.title')} subtitle={t('onboarding.allergy.subtitle')} />
      <View style={styles.chips}>
        <Chip label={t('onboarding.allergy.none')} selected={allergens.length === 0} onPress={clear} />
        {ALLERGENS.map((a) => (
          <Chip key={a} label={t(`labels.allergen.${a}`)} selected={allergens.includes(a)} onPress={() => toggle(a)} />
        ))}
      </View>
      <View style={styles.note}>
        <Info size={18} color={colors.info} />
        <Text style={styles.noteText}>{t('onboarding.allergy.note')}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  note: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', marginTop: spacing.sm },
  noteText: { ...font.caption, flex: 1, color: colors.text },
});
