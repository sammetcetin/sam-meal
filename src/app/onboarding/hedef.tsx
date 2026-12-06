import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Dumbbell, Scale, TrendingDown } from 'lucide-react-native';
import { Button, OnboardingHeader, OptionCard, Screen } from '@/components';
import { GOALS, type Goal } from '@/core/calories';
import { useProfileStore } from '@/store/profile';
import { colors } from '@/theme';

const ICONS: Record<Goal, typeof Scale> = { 'kilo-ver': TrendingDown, koru: Scale, 'kas-yap': Dumbbell };

export default function GoalStep() {
  const router = useRouter();
  const { t } = useTranslation();
  const goal = useProfileStore((s) => s.draft.goal);
  const setGoal = useProfileStore((s) => s.setGoal);

  return (
    <Screen
      footer={
        <Button title={t('common.continue')} disabled={!goal} onPress={() => router.push('/onboarding/beden')} />
      }
    >
      <OnboardingHeader
        step={1}
        title={t('onboarding.goal.title')}
        subtitle={t('onboarding.goal.subtitle')}
      />
      {GOALS.map((g) => {
        const Icon = ICONS[g];
        return (
          <OptionCard
            key={g}
            title={t(`onboarding.goal.options.${g}.title`)}
            description={t(`onboarding.goal.options.${g}.desc`)}
            icon={<Icon size={22} color={colors.primaryDark} />}
            selected={goal === g}
            onPress={() => setGoal(g)}
          />
        );
      })}
    </Screen>
  );
}
