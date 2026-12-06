// Uygulamanın görsel dili: krem zemin, koyu yeşil vurgu, sıcak turuncu eylem rengi.
export const colors = {
  background: '#F4EFE6',
  surface: '#FCFAF5',
  surfaceMuted: '#EFE8DA',
  border: '#E3DACA',

  text: '#1E2A22',
  textMuted: '#6B6A5E',
  textInverse: '#FFFFFF',

  primary: '#3E7552', // seçili kartlar, ilerleme çubuğu
  primaryDark: '#1F3A2A', // büyük rakamlar, koyu kartlar
  primarySoft: '#E4EBDF', // seçili kart zemini

  accent: '#E0A24C', // ana eylem butonu
  accentDark: '#C98A35',
  accentDisabled: '#EDD3A4',

  danger: '#C2473A',
  info: '#4A78A8',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  pill: 999,
} as const;

export const font = {
  title: { fontSize: 30, fontWeight: '800' as const, color: colors.text, letterSpacing: -0.5 },
  heading: { fontSize: 20, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 16, fontWeight: '400' as const, color: colors.text },
  bodyStrong: { fontSize: 16, fontWeight: '600' as const, color: colors.text },
  caption: { fontSize: 13, fontWeight: '400' as const, color: colors.textMuted },
  number: { fontSize: 56, fontWeight: '800' as const, color: colors.primaryDark, fontVariant: ['tabular-nums' as const] },
} as const;

export const shadow = {
  card: {
    shadowColor: '#3A3020',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
} as const;
