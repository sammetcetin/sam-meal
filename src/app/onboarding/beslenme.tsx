import { StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Beef, Fish, Leaf, Milk, Moon } from 'lucide-react-native';
import { Button, OnboardingHeader, OptionCard, Screen } from '@/components';
import { EATING_STYLES, type EatingStyle } from '@/core/preferences';
import { useProfileStore } from '@/store/profile';
import { colors, font, spacing } from '@/theme';

const ICONS: Record<EatingStyle, typeof Beef> = { hepsi: Beef, pesketaryen: Fish, vejetaryen: Milk, vegan: Leaf };

export default function DietStep() {
  const router = useRouter();
  const { t } = useTranslation();
  const eating = useProfileStore((s) => s.prefs.eating);
  const halal = useProfileStore((s) => s.prefs.halal);
  const setEating = useProfileStore((s) => s.setEating);
  const setHalal = useProfileStore((s) => s.setHalal);

  return (
    <Screen
      footer={
        <Button
          title={t('common.continue')}
          disabled={!eating}
          onPress={() => router.push('/onboarding/alerjiler')}
        />
      }
    >
      <OnboardingHeader step={4} title={t('onboarding.diet.title')} subtitle={t('onboarding.diet.subtitle')} />
      {EATING_STYLES.map((e) => {
        const Icon = ICONS[e];
        return (
          <OptionCard
            key={e}
            title={t(`onboarding.diet.options.${e}.title`)}
            description={t(`onboarding.diet.options.${e}.desc`)}
            icon={<Icon size={22} color={colors.primaryDark} />}
            selected={eating === e}
            onPress={() => setEating(e)}
          />
        );
      })}
      <Text style={styles.label}>{t('onboarding.diet.extra')}</Text>
      <OptionCard
        indicator="check"
        title={t('onboarding.diet.halal.title')}
        description={t('onboarding.diet.halal.desc')}
        icon={<Moon size={22} color={colors.primaryDark} />}
        selected={halal}
        onPress={() => setHalal(!halal)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { ...font.bodyStrong, marginTop: spacing.sm },
});
