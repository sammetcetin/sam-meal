import { Stack } from 'expo-router';
import { colors } from '@/theme';

/** Onboarding adımları: başlıksız, kendi geri tuşu olan ekranlar. */
export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
