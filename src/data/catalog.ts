/**
 * Uygulamaya gömülü tohum verisi (salt okunur) ve kimliğe göre erişim.
 * JSON dosyaları `npm run build:ingredients` / `npm run build:recipes` ile üretilir.
 */
import ingredientsFile from './ingredients.json';
import recipesFile from './recipes.json';
import type { Ingredient, IngredientsFile, Recipe, RecipesFile } from './types';

export const recipes: Recipe[] = (recipesFile as RecipesFile).recipes;
export const recipeById: ReadonlyMap<string, Recipe> = new Map(recipes.map((r) => [r.id, r]));
export const ingredientById: ReadonlyMap<string, Ingredient> = new Map(
  (ingredientsFile as IngredientsFile).ingredients.map((i) => [i.id, i]),
);

/** Arayüz diline göre ad: İngilizce ad yoksa Türkçe. */
export function localName(item: { name: { tr: string; en?: string } }, language: string): string {
  return (language === 'en' && item.name.en) || item.name.tr;
}
