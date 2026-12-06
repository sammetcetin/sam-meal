import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Check, Flame } from 'lucide-react-native';
import { Button, ProgressRing, Screen } from '@/components';
import { dateKey, eatenTotals, planDayIndex, streak } from '@/core/tracking';
import { localName, recipeById } from '@/data/catalog';
import { useWeekPlan } from '@/hooks/useWeekPlan';
import { formatDayDate, formatNumber as n, formatUpper } from '@/i18n/format';
import { useTrackingStore } from '@/store/tracking';
import { colors, font, radius, spacing } from '@/theme';

export default function CaloriesScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const { targets, plan, planStart } = useWeekPlan();
  const log = useTrackingStore((s) => s.eaten);
  const toggleMeal = useTrackingStore((s) => s.toggleMeal);

  if (!targets) {
    return (
      <Screen footer={<Button title={t('plan.start')} onPress={() => router.push('/onboarding/hedef')} />}>
        <Text style={font.title}>{t('calories.title')}</Text>
        <Text style={font.body}>{t('calories.noProfile')}</Text>
      </Screen>
    );
  }
  if (!plan) {
    return (
      <Screen>
        <Text style={font.title}>{t('calories.title')}</Text>
        <Text style={font.body}>{t('calories.error')}</Text>
      </Screen>
    );
  }

  const now = new Date();
  const today = dateKey(now);
  const dayIndex = planDayIndex(planStart, today, plan.days.length);
  const day = plan.days[dayIndex];
  const eaten = log[today];
  const totals = eatenTotals(day, eaten);
  const streakDays = streak(log, today);
  const left = targets.kcal - totals.kcal;

  let status: string;
  if (totals.kcal > targets.kcalRange[1]) status = t('calories.over', { value: n(totals.kcal - targets.kcal) });
  else if (totals.kcal >= targets.kcalRange[0]) status = t('calories.done');
  else status = t('calories.remaining', { value: n(left) });

  return (
    <Screen>
      <View style={styles.head}>
        <Text style={font.title}>{t('calories.title')}</Text>
        <Text style={font.caption}>
          {formatDayDate(now)} · {t('calories.planDay', { n: dayIndex + 1 })}
        </Text>
      </View>

      <View style={styles.rings}>
        <View style={styles.ringBox}>
          <ProgressRing
            value={totals.kcal}
            max={targets.kcal}
            label={n(totals.kcal)}
            sublabel={t('calories.kcal')}
            accessibilityLabel={t('calories.ringKcal')}
          />
          <Text style={styles.ringCaption}>
            {t('calories.kcalOf', { eaten: n(totals.kcal), target: n(targets.kcal) })}
          </Text>
        </View>
        <View style={styles.ringBox}>
          <ProgressRing
            value={totals.protein}
            max={targets.proteinG}
            label={n(totals.protein, 0)}
            sublabel={t('calories.protein')}
            color={colors.accent}
            accessibilityLabel={t('calories.ringProtein')}
          />
          <Text style={styles.ringCaption}>
            {t('calories.proteinOf', { eaten: n(totals.protein, 0), target: n(targets.proteinG) })}
          </Text>
        </View>
      </View>
      <Text style={styles.status}>{status}</Text>

      <View style={styles.streak}>
        <Flame size={22} color={streakDays ? colors.accentDark : colors.textMuted} />
        <View style={styles.streakText}>
          {streakDays ? <Text style={font.bodyStrong}>{t('calories.streak', { count: streakDays })}</Text> : null}
          {!eaten || !Object.keys(eaten).length ? (
            <Text style={font.caption}>{streakDays ? t('calories.streakKeep') : t('calories.streakStart')}</Text>
          ) : null}
        </View>
      </View>

      {day.meals.map((m) => {
        const ate = !!eaten?.[m.meal];
        const mealName = t(`plan.meals.${m.meal}`);
        const kcal = m.dishes.reduce((s, d) => s + d.kcal, 0);
        const protein = m.dishes.reduce((s, d) => s + d.protein, 0);
        return (
          <Pressable
            key={m.meal}
            accessibilityRole="checkbox"
            aria-checked={ate}
            accessibilityLabel={t('calories.markAte', { meal: mealName })}
            onPress={() => toggleMeal(today, m.meal)}
            style={[styles.meal, ate && styles.mealAte]}
          >
            <View style={styles.mealText}>
              <Text style={styles.mealTitle}>{formatUpper(mealName)}</Text>
              {m.dishes.map((d) => {
                const r = recipeById.get(d.recipeId);
                return (
                  <Text key={d.recipeId} style={font.bodyStrong}>
                    {r ? localName(r, i18n.language) : d.recipeId}
                  </Text>
                );
              })}
              <Text style={font.caption}>
                {n(kcal)} kcal · {t('plan.proteinG', { value: n(protein, 0) })}
              </Text>
            </View>
            <View style={[styles.check, ate && styles.checkOn]}>
              {ate ? <Check size={18} color={colors.textInverse} strokeWidth={3} /> : null}
              <Text style={[styles.checkLabel, ate && styles.checkLabelOn]}>{t('calories.ate')}</Text>
            </View>
          </Pressable>
        );
      })}

      <Text style={styles.note}>{t('calories.note')}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.xs },
  rings: { flexDirection: 'row', justifyContent: 'space-around' },
  ringBox: { alignItems: 'center', gap: spacing.sm },
  ringCaption: { ...font.caption, fontVariant: ['tabular-nums'] },
  status: { ...font.bodyStrong, textAlign: 'center', color: colors.primaryDark },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  streakText: { flex: 1, gap: 2 },
  meal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  mealAte: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  mealText: { flex: 1, gap: 2 },
  mealTitle: { ...font.caption, fontWeight: '700', letterSpacing: 1 },
  check: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  checkOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkLabel: { ...font.bodyStrong, fontSize: 15 },
  checkLabelOn: { color: colors.textInverse },
  note: { ...font.caption, textAlign: 'center' },
});
