import { StyleSheet, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { CalendarCheck, Repeat, Salad, ShoppingBasket } from 'lucide-react-native';
import { Button, Screen } from '@/components';
import { useProfileHydrated, useProfileStore } from '@/store/profile';
import { colors, font, radius, spacing } from '@/theme';

export default function Welcome() {
  const router = useRouter();
  const { t } = useTranslation();
  const hydrated = useProfileHydrated();
  const onboarded = useProfileStore((s) => s.onboarded);

  const features = [
    { icon: CalendarCheck, text: t('welcome.features.plan') },
    { icon: ShoppingBasket, text: t('welcome.features.market') },
    { icon: Repeat, text: t('welcome.features.swap') },
  ];

  // Kayıtlı profil okunana kadar boş zemin; onboarding bitmişse doğrudan plana.
  if (!hydrated) return <View style={styles.blank} />;
  if (onboarded) return <Redirect href="/plan" />;

  return (
    <Screen
      footer={
        <View style={{ gap: spacing.sm }}>
          <Button title={t('common.start')} onPress={() => router.push('/onboarding/hedef')} />
          {__DEV__ && (
            <Button variant="link" title="Bileşen vitrini (geliştirici)" onPress={() => router.push('/dev')} />
          )}
        </View>
      }
    >
      <View style={styles.hero}>
        <Text style={styles.badge}>{t('welcome.badge')}</Text>
        <View style={styles.logoRow}>
          <View style={styles.logo}>
            <Salad size={34} color={colors.textInverse} />
          </View>
          <Text style={styles.brand}>Sam Meal</Text>
        </View>
        <Text style={styles.tagline}>{t('welcome.tagline')}</Text>
      </View>

      <View style={styles.features}>
        {features.map(({ icon: Icon, text }) => (
          <View key={text} style={styles.feature}>
            <View style={styles.featureIcon}>
              <Icon size={22} color={colors.primary} />
            </View>
            <Text style={styles.featureText}>{text}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.footnote}>{t('welcome.openSource')}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  blank: { flex: 1, backgroundColor: colors.background },
  hero: { alignItems: 'center', gap: spacing.lg, marginTop: spacing.xxl * 2 },
  badge: {
    ...font.caption,
    fontSize: 15,
    color: colors.primaryDark,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { ...font.title, fontSize: 42 },
  tagline: { ...font.heading, fontSize: 24, textAlign: 'center', lineHeight: 30 },
  features: {
    marginTop: spacing.xl,
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  feature: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { ...font.body, flex: 1 },
  footnote: { ...font.caption, textAlign: 'center', marginTop: 'auto' },
});
