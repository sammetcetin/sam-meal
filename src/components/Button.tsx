import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';
import { colors, radius, shadow } from '@/theme';

type Props = {
  title: string;
  onPress?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'link';
  style?: ViewStyle;
};

export function Button({ title, onPress, disabled, variant = 'primary', style }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && [styles.primary, shadow.card],
        variant === 'primary' && disabled && styles.primaryDisabled,
        variant === 'secondary' && styles.secondary,
        variant === 'link' && styles.link,
        pressed && !disabled && { opacity: 0.85 },
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          variant === 'link' && styles.linkLabel,
          disabled && variant === 'primary' && styles.labelDisabled,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  primary: { backgroundColor: colors.accent },
  primaryDisabled: { backgroundColor: colors.accentDisabled, elevation: 0, shadowOpacity: 0 },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  link: { minHeight: 40, backgroundColor: 'transparent' },
  label: { fontSize: 18, fontWeight: '600', color: colors.text },
  linkLabel: { fontSize: 16, color: colors.primaryDark, textDecorationLine: 'underline' },
  labelDisabled: { color: colors.textMuted },
});
