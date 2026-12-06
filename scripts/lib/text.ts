const TR_MAP: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

/** Türkçe addan kalıcı kimlik: "Süt, tam yağlı (%3)" → "sut-tam-yagli-3". */
export function slugify(name: string): string {
  return name
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, (c) => TR_MAP[c] ?? c)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Büyük dizileri her öğe bir satırda olacak biçimde yazar: git farkları okunur kalır. */
export function jsonLines<T extends object>(meta: object, key: string, list: T[]): string {
  const head = JSON.stringify(meta).slice(0, -1);
  const sep = head.endsWith('{') ? '' : ',';
  return `${head}${sep}"${key}":[\n${list.map((x) => JSON.stringify(x)).join(',\n')}\n]}\n`;
}
