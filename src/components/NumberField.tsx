import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';

type Props = {
  label: string;
  unit: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  /** Değer geçersizse gösterilecek metin (dokunulduktan sonra). */
  error?: string;
  decimals?: boolean;
};

/** "Boy  [ 170 ] cm" gibi birimli sayı girişi. Virgül de ondalık ayırıcı kabul edilir. */
export function NumberField({ label, unit, value, onChange, error, decimals = false }: Props) {
  const [text, setText] = useState(value == null ? '' : String(value).replace('.', ','));
  const [touched, setTouched] = useState(false);

  const handle = (raw: string) => {
    const cleaned = raw.replace(decimals ? /[^0-9.,]/g : /[^0-9]/g, '');
    setText(cleaned);
    const n = Number(cleaned.replace(',', '.'));
    onChange(cleaned === '' || !Number.isFinite(n) ? undefined : n);
  };

  const showError = touched && !!error;
  return (
    <View style={styles.wrap}>
      <View style={[styles.row, showError && styles.rowError]}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          accessibilityLabel={`${label} (${unit})`}
          value={text}
          onChangeText={handle}
          onBlur={() => setTouched(true)}
          keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
          inputMode={decimals ? 'decimal' : 'numeric'}
          maxLength={5}
          placeholder="—"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />
        <Text style={styles.unit}>{unit}</Text>
      </View>
      {showError ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  rowError: { borderColor: colors.danger },
  label: { flex: 1, fontSize: 18, fontWeight: '600', color: colors.text },
  input: {
    minWidth: 72,
    paddingVertical: spacing.sm,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'right',
    color: colors.primaryDark,
  },
  unit: { width: 32, fontSize: 16, color: colors.textMuted },
  error: { fontSize: 14, color: colors.danger, marginLeft: spacing.lg },
});
