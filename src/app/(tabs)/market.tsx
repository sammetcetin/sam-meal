import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react-native';
import { Button, Screen } from '@/components';
import { buildShoppingList } from '@/core/shopping';
import { ingredientById, localName, recipeById } from '@/data/catalog';
import { useWeekPlan } from '@/hooks/useWeekPlan';
import { formatGrams, formatNumber as n, formatUpper } from '@/i18n/format';
import { useCheckedItems, useShoppingStore } from '@/store/shopping';
import { colors, font, radius, spacing } from '@/theme';

export default function MarketScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const { targets, plan, planSeed } = useWeekPlan();
  const checked = useCheckedItems(planSeed);
  const toggle = useShoppingStore((s) => s.toggle);

  if (!targets) {
    return (
      <Screen footer={<Button title={t('plan.start')} onPress={() => router.push('/onboarding/hedef')} />}>
        <Text style={font.title}>{t('market.title')}</Text>
        <Text style={font.body}>{t('market.noProfile')}</Text>
      </Screen>
    );
  }
  if (!plan) {
    return (
      <Screen>
        <Text style={font.title}>{t('market.title')}</Text>
        <Text style={font.body}>{t('market.error')}</Text>
      </Screen>
    );
  }

  const list = buildShoppingList(plan, recipeById, ingredientById);
  const total = list.aisles.reduce((s, a) => s + a.items.length, 0);
  const done = list.aisles.reduce((s, a) => s + a.items.filter((i) => checked[i.ingredientId]).length, 0);

  return (
    <Screen>
      <View style={styles.head}>
        <Text style={font.title}>{t('market.title')}</Text>
        <Text style={font.caption}>{t('market.subtitle', { count: total })}</Text>
      </View>

      <View style={styles.totalCard}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>{t('market.total')}</Text>
          <Text style={styles.totalValue}>{t('market.totalValue', { value: n(Math.round(list.totalCost)) })}</Text>
        </View>
        <Text style={styles.progress}>{t('market.progress', { done, total })}</Text>
      </View>

      {list.aisles.map(({ aisle, items }) => (
        <View key={aisle} style={styles.aisle}>
          <Text style={styles.aisleTitle}>{formatUpper(t(`labels.aisle.${aisle}`))}</Text>
          {items.map((item) => {
            const ing = ingredientById.get(item.ingredientId);
            const name = ing ? localName(ing, i18n.language) : item.ingredientId;
            const isChecked = !!checked[item.ingredientId];
            return (
              <Pressable
                key={item.ingredientId}
                accessibilityRole="checkbox"
                aria-checked={isChecked}
                accessibilityLabel={t('market.checkItem', { name })}
                onPress={() => toggle(planSeed, item.ingredientId)}
                style={styles.row}
              >
                <View style={[styles.box, isChecked && styles.boxOn]}>
                  {isChecked ? <Check size={14} color={colors.textInverse} strokeWidth={3} /> : null}
                </View>
                <Text style={[styles.name, isChecked && styles.done]}>{name}</Text>
                <View style={styles.amount}>
                  <Text style={[styles.grams, isChecked && styles.done]}>{formatGrams(item.grams)}</Text>
                  {item.estCost != null ? (
                    <Text style={font.caption}>{n(item.estCost, item.estCost < 10 ? 1 : 0)} TL</Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}

      <Text style={styles.note}>{t('market.note')}</Text>
      {list.unpricedCount ? (
        <Text style={styles.note}>{t('market.unpriced', { count: list.unpricedCount })}</Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.xs },
  totalCard: { gap: spacing.xs, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.primaryDark },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  totalLabel: { ...font.bodyStrong, color: colors.primarySoft },
  totalValue: { fontSize: 26, fontWeight: '800', color: colors.textInverse, fontVariant: ['tabular-nums'] },
  progress: { ...font.caption, color: colors.primarySoft },
  aisle: {
    gap: spacing.xs,
    padding: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  aisleTitle: { ...font.caption, fontWeight: '700', letterSpacing: 1, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  box: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  name: { ...font.body, flex: 1 },
  done: { color: colors.textMuted, textDecorationLine: 'line-through' },
  amount: { alignItems: 'flex-end' },
  grams: { ...font.bodyStrong, fontVariant: ['tabular-nums'] },
  note: { ...font.caption, textAlign: 'center' },
});
