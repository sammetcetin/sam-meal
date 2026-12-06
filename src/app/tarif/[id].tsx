import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, Clock } from 'lucide-react-native';
import { Chip, Screen, Stepper } from '@/components';
import ingredientsFile from '@/data/ingredients.json';
import recipesFile from '@/data/recipes.json';
import { dietsFor } from '@/data/diet';
import type { Ingredient, IngredientsFile, Recipe, RecipesFile } from '@/data/types';
import { formatNumber as n } from '@/i18n/format';
import { colors, font, radius, spacing } from '@/theme';

const recipeById = new Map<string, Recipe>((recipesFile as RecipesFile).recipes.map((r) => [r.id, r]));
const ingredientById = new Map<string, Ingredient>(
  (ingredientsFile as IngredientsFile).ingredients.map((i) => [i.id, i]),
);

/** 1500 → "1,5 kg", 250 → "250 g", 2,5 → "2,5 g". */
function formatGrams(g: number): string {
  if (g >= 1000) return `${n(g / 1000, 2)} kg`;
  if (g < 10) return `${n(g, 1)} g`;
  return `${n(Math.round(g))} g`;
}

export default function RecipeScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const { id, porsiyon } = useLocalSearchParams<{ id: string; porsiyon?: string }>();
  const recipe = recipeById.get(id);
  const [cookServings, setCookServings] = useState(recipe?.servings ?? 1);

  const back = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('recipe.back')}
      hitSlop={12}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/plan'))}
      style={styles.back}
    >
      <ChevronLeft size={26} color={colors.text} />
    </Pressable>
  );

  if (!recipe) {
    return (
      <Screen>
        {back}
        <Text style={font.body}>{t('recipe.notFound')}</Text>
      </Screen>
    );
  }

  const name = (i18n.language === 'en' && recipe.name.en) || recipe.name.tr;
  const ps = recipe.perServing;
  const myServings = porsiyon ? Number(porsiyon) : null;
  const scale = cookServings / recipe.servings;
  const diets = dietsFor(recipe.contentTags);

  return (
    <Screen>
      {back}
      <View style={styles.head}>
        <Text style={styles.meta}>
          {t(`labels.cuisine.${recipe.cuisine}`)} · {t(`labels.kind.${recipe.kind}`)}
        </Text>
        <Text style={font.title} accessibilityRole="header">
          {name}
        </Text>
        <View style={styles.timeRow}>
          <Clock size={16} color={colors.textMuted} />
          <Text style={font.caption}>{t('recipe.time', { prep: recipe.prepMin, cook: recipe.cookMin })}</Text>
        </View>
      </View>

      {myServings ? (
        <View style={styles.portion}>
          <Text style={styles.portionTitle}>{t('recipe.yourPortion', { value: n(myServings) })}</Text>
          <Text style={styles.portionText}>
            {t('recipe.yourPortionDetail', {
              kcal: n(Math.round(ps.kcal * myServings)),
              protein: n(ps.protein * myServings, 0),
            })}
          </Text>
        </View>
      ) : null}

      <View>
        <Text style={styles.sectionLabel}>{t('recipe.perServing')}</Text>
        <View style={styles.macros}>
          <Macro value={n(ps.kcal)} label={t('recipe.macros.kcal')} />
          <Macro value={`${n(ps.protein, 0)} g`} label={t('recipe.macros.protein')} />
          <Macro value={`${n(ps.fat, 0)} g`} label={t('recipe.macros.fat')} />
          <Macro value={`${n(ps.carbs, 0)} g`} label={t('recipe.macros.carbs')} />
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHead}>
          <Text style={font.heading}>{t('recipe.ingredients')}</Text>
        </View>
        <Stepper
          label={t('recipe.cookServings')}
          value={cookServings}
          min={1}
          max={12}
          onChange={setCookServings}
        />
        {recipe.ingredients.map((it) => {
          const ing = ingredientById.get(it.ingredientId);
          const ingName = ing ? (i18n.language === 'en' && ing.name.en) || ing.name.tr : it.ingredientId;
          return (
            <View key={it.ingredientId} style={styles.ingRow}>
              <Text style={styles.ingName}>{ingName}</Text>
              <View style={styles.ingAmount}>
                <Text style={styles.ingGrams}>{formatGrams(it.grams * scale)}</Text>
                {/* Ev ölçüsü tarifin kendi porsiyonu içindir; ölçeklenince gösterilmez. */}
                {it.note && scale === 1 ? <Text style={font.caption}>{it.note}</Text> : null}
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.card}>
        <Text style={font.heading}>{t('recipe.steps')}</Text>
        {recipe.steps.map((step, i) => (
          <View key={i} style={styles.step}>
            <Text style={styles.stepNum}>{i + 1}</Text>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
      </View>

      <Section title={t('recipe.equipment')}>
        {recipe.equipment.length ? (
          recipe.equipment.map((e) => <Chip key={e} label={t(`labels.equipment.${e}`)} />)
        ) : (
          <Text style={font.body}>{t('recipe.noEquipment')}</Text>
        )}
      </Section>
      <Section title={t('recipe.allergens')}>
        {recipe.allergens.length ? (
          recipe.allergens.map((a) => <Chip key={a} label={t(`labels.allergen.${a}`)} />)
        ) : (
          <Text style={font.body}>{t('recipe.none')}</Text>
        )}
      </Section>
      <Section title={t('recipe.diets')}>
        {diets.length ? (
          diets.map((d) => <Chip key={d} label={t(`labels.diet.${d}`)} />)
        ) : (
          <Text style={font.body}>{t('recipe.none')}</Text>
        )}
      </Section>

      <Text style={styles.cost}>{t('recipe.cost', { value: n(recipe.estCostPerServing, 0) })}</Text>
    </Screen>
  );
}

function Macro({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.macro}>
      <Text style={styles.macroValue}>{value}</Text>
      <Text style={font.caption}>{label}</Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{title}</Text>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start', marginLeft: -6 },
  head: { gap: spacing.xs },
  meta: { ...font.caption, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, color: colors.primary },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  portion: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.primaryDark, gap: 2 },
  portionTitle: { ...font.bodyStrong, color: colors.textInverse },
  portionText: { ...font.caption, color: colors.primarySoft },
  sectionLabel: { ...font.caption, fontWeight: '700', marginBottom: spacing.sm },
  macros: { flexDirection: 'row', gap: spacing.sm },
  macro: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  macroValue: { fontSize: 18, fontWeight: '800', color: colors.primaryDark },
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between' },
  ingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  ingName: { ...font.body, flex: 1 },
  ingAmount: { alignItems: 'flex-end', maxWidth: '45%' },
  ingGrams: { ...font.bodyStrong, fontVariant: ['tabular-nums'] },
  step: { flexDirection: 'row', gap: spacing.md },
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    textAlign: 'center',
    lineHeight: 26,
    overflow: 'hidden',
    fontWeight: '700',
    color: colors.textInverse,
    backgroundColor: colors.primary,
  },
  stepText: { ...font.body, flex: 1, lineHeight: 23 },
  section: { gap: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cost: { ...font.caption, textAlign: 'center' },
});
