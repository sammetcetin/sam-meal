import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ChevronRight, RefreshCw } from 'lucide-react-native';
import { Button, Screen } from '@/components';
import { calculateTargets, type CalorieTargets } from '@/core/calories';
import { generateWeekPlan, type DayPlan, type WeekPlan } from '@/core/planner';
import recipesFile from '@/data/recipes.json';
import type { Recipe, RecipesFile } from '@/data/types';
import { formatNumber as n } from '@/i18n/format';
import { completeProfile, useProfileStore } from '@/store/profile';
import { colors, font, radius, spacing } from '@/theme';

const { recipes } = recipesFile as RecipesFile;
const recipeById = new Map<string, Recipe>(recipes.map((r) => [r.id, r]));
const REQUESTED_REPEAT_LIMIT = 2;

/** Hedeflere ve tohuma göre haftalık plan; tarif bulunamazsa null. (~2 ms; React Compiler önbelleğe alır.) */
function buildPlan(targets: CalorieTargets, seed: number): WeekPlan | null {
  try {
    return generateWeekPlan(recipes, targets, { seed, maxRepeatsPerWeek: REQUESTED_REPEAT_LIMIT });
  } catch {
    return null;
  }
}

export default function PlanScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const draft = useProfileStore((s) => s.draft);
  const planSeed = useProfileStore((s) => s.planSeed);
  const regeneratePlan = useProfileStore((s) => s.regeneratePlan);
  const [dayIndex, setDayIndex] = useState(0);

  const profile = completeProfile(draft);
  const targets = profile ? calculateTargets(profile) : null;
  const plan = targets ? buildPlan(targets, planSeed) : null;

  if (!targets) {
    return (
      <Screen footer={<Button title={t('plan.start')} onPress={() => router.push('/onboarding/hedef')} />}>
        <Text style={font.title}>{t('plan.title')}</Text>
        <Text style={font.body}>{t('plan.noProfile')}</Text>
      </Screen>
    );
  }

  const day = plan?.days[dayIndex];
  const nameOf = (r: Recipe) => (i18n.language === 'en' && r.name.en) || r.name.tr;

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={font.title}>{t('plan.title')}</Text>
          <Text style={font.caption}>
            {t('plan.target', { kcal: n(targets.kcal), protein: n(targets.proteinG) })}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('plan.regenerate')}
          onPress={regeneratePlan}
          style={styles.refresh}
          hitSlop={8}
        >
          <RefreshCw size={20} color={colors.primaryDark} />
        </Pressable>
      </View>

      {!plan || !day ? (
        <Text style={font.body}>{t('plan.error')}</Text>
      ) : (
        <>
          <View style={styles.days} accessibilityRole="tablist">
            {plan.days.map((d, i) => (
              <Pressable
                key={i}
                accessibilityRole="tab"
                accessibilityState={{ selected: i === dayIndex }}
                accessibilityLabel={t('plan.day', { n: i + 1 })}
                onPress={() => setDayIndex(i)}
                style={[styles.dayChip, i === dayIndex && styles.dayChipOn]}
              >
                <Text style={[styles.dayNum, i === dayIndex && styles.dayNumOn]}>{i + 1}</Text>
                <View style={[styles.dot, !(d.kcalOk && d.proteinOk) && styles.dotWarn]} />
              </Pressable>
            ))}
          </View>

          <DaySummary day={day} />

          {day.meals.map((m) => (
            <View key={m.meal} style={styles.meal}>
              <Text style={styles.mealTitle}>{t(`plan.meals.${m.meal}`)}</Text>
              {m.dishes.map((dish) => {
                const recipe = recipeById.get(dish.recipeId);
                if (!recipe) return null;
                return (
                  <Pressable
                    key={dish.recipeId}
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({
                        pathname: '/tarif/[id]',
                        params: { id: dish.recipeId, porsiyon: String(dish.servings) },
                      })
                    }
                    style={({ pressed }) => [styles.dish, pressed && styles.pressed]}
                  >
                    <View style={styles.dishText}>
                      <Text style={styles.dishName}>{nameOf(recipe)}</Text>
                      <Text style={font.caption}>
                        {t('plan.servings', { value: n(dish.servings) })}
                        {' · '}
                        {t('plan.minutes', { value: recipe.prepMin + recipe.cookMin })}
                      </Text>
                    </View>
                    <View style={styles.dishNums}>
                      <Text style={styles.dishKcal}>{n(dish.kcal)} kcal</Text>
                      <Text style={font.caption}>{t('plan.proteinG', { value: n(dish.protein, 0) })}</Text>
                    </View>
                    <ChevronRight size={18} color={colors.textMuted} />
                  </Pressable>
                );
              })}
            </View>
          ))}

          {plan.repeatLimitUsed > REQUESTED_REPEAT_LIMIT ? (
            <Text style={font.caption}>{t('plan.relaxed', { n: plan.repeatLimitUsed })}</Text>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function DaySummary({ day }: { day: DayPlan }) {
  const { t } = useTranslation();
  const warnings = [!day.kcalOk && t('plan.kcalOff'), !day.proteinOk && t('plan.proteinLow')].filter(Boolean);
  return (
    <View style={styles.summary}>
      <Text style={styles.summaryLabel}>{t('plan.dayTotal')}</Text>
      <Text style={styles.summaryValue}>
        {n(day.kcal)} kcal · {t('plan.proteinG', { value: n(day.protein, 0) })}
      </Text>
      {warnings.map((w) => (
        <View key={String(w)} style={styles.warn}>
          <AlertTriangle size={16} color={colors.accentDark} />
          <Text style={styles.warnText}>{w}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  headerText: { flex: 1, gap: spacing.xs },
  refresh: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  days: { flexDirection: 'row', gap: spacing.xs },
  dayChip: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayChipOn: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  dayNum: { fontSize: 17, fontWeight: '700', color: colors.text },
  dayNumOn: { color: colors.textInverse },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  dotWarn: { backgroundColor: colors.accent },
  summary: {
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  summaryLabel: { ...font.caption, fontWeight: '700' },
  summaryValue: { ...font.bodyStrong, fontVariant: ['tabular-nums'] },
  warn: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs },
  warnText: { ...font.caption, color: colors.text },
  meal: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mealTitle: { ...font.caption, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  dish: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pressed: { opacity: 0.6 },
  dishText: { flex: 1, gap: 2 },
  dishName: { ...font.bodyStrong },
  dishNums: { alignItems: 'flex-end', gap: 2 },
  dishKcal: { ...font.bodyStrong, fontVariant: ['tabular-nums'] },
});
