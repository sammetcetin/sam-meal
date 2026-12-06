import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Flame, ShoppingCart, UserRound } from 'lucide-react-native';
import { colors } from '@/theme';

export default function TabsLayout() {
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="plan"
        options={{ title: t('tabs.plan'), tabBarIcon: ({ color, size }) => <CalendarDays color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="calories"
        options={{ title: t('tabs.calories'), tabBarIcon: ({ color, size }) => <Flame color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="market"
        options={{ title: t('tabs.market'), tabBarIcon: ({ color, size }) => <ShoppingCart color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: t('tabs.profile'), tabBarIcon: ({ color, size }) => <UserRound color={color} size={size} /> }}
      />
    </Tabs>
  );
}
