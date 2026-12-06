import { DIETS, type ContentTag, type Diet } from './types.ts';

/** Her diyette bulunmaması gereken içerik etiketleri. */
const EXCLUDED_BY_DIET: Record<Diet, readonly ContentTag[]> = {
  vegan: ['hayvansal'],
  vejetaryen: ['et', 'deniz-urunu', 'jelatin'],
  pesketaryen: ['et', 'jelatin'],
  helal: ['domuz', 'alkol'],
};

export function fitsDiet(tags: readonly ContentTag[], diet: Diet): boolean {
  return EXCLUDED_BY_DIET[diet].every((tag) => !tags.includes(tag));
}

/** Etiketleri verilen bir malzemenin (veya tarifin) uyduğu diyetler. */
export function dietsFor(tags: readonly ContentTag[]): Diet[] {
  return DIETS.filter((diet) => fitsDiet(tags, diet));
}
