import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Armchair, Bike, Dumbbell, Footprints, HardHat } from 'lucide-react-native';
import { Button, OnboardingHeader, OptionCard, Screen } from '@/components';
import { ACTIVITY_LEVELS, type ActivityLevel } from '@/core/calories';
import { useProfileStore } from '@/store/profile';
import { colors } from '@/theme';

const ICONS: Record<ActivityLevel, typeof Armchair> = {
  hareketsiz: Armchair,
  hafif: Footprints,
  orta: Bike,
  yuksek: Dumbbell,
  'cok-yuksek': HardHat,
};

export default function ActivityStep() {
  const router = useRouter();
  const { t } = useTranslation();
  const activity = useProfileStore((s) => s.draft.activity);
  const setActivity = useProfileStore((s) => s.setActivity);

  return (
    <Screen
      footer={
        <Button
          title={t('common.continue')}
          disabled={!activity}
          onPress={() => router.push('/onboarding/hedefler')}
        />
      }
    >
      <OnboardingHeader
        step={3}
        title={t('onboarding.activity.title')}
        subtitle={t('onboarding.activity.subtitle')}
      />
      {ACTIVITY_LEVELS.map((a) => {
        const Icon = ICONS[a];
        return (
          <OptionCard
            key={a}
            title={t(`onboarding.activity.options.${a}.title`)}
            description={t(`onboarding.activity.options.${a}.desc`)}
            icon={<Icon size={22} color={colors.primaryDark} />}
            selected={activity === a}
            onPress={() => setActivity(a)}
          />
        );
      })}
    </Screen>
  );
}
