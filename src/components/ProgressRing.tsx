import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, font } from '@/theme';

type Props = {
  value: number;
  max: number;
  /** Halkanın ortasındaki büyük metin. */
  label: string;
  /** Ortadaki küçük metin. */
  sublabel?: string;
  size?: number;
  stroke?: number;
  color?: string;
  accessibilityLabel?: string;
};

/** Kalori ve protein için dairesel ilerleme göstergesi. Hedef aşılırsa halka dolu kalır. */
export function ProgressRing({
  value,
  max,
  label,
  sublabel,
  size = 140,
  stroke = 12,
  color = colors.primary,
  accessibilityLabel,
}: Props) {
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <View
      style={{ width: size, height: size }}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: Math.round(max), now: Math.round(value) }}
    >
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceMuted} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - ratio)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={styles.label}>{label}</Text>
        {sublabel ? <Text style={font.caption}>{sublabel}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 26, fontWeight: '800', color: colors.primaryDark, fontVariant: ['tabular-nums'] },
});
