// ---nihi
// title: Split Bar
// description: One bar divided into colored parts with a legend, whose borders slide when the amounts change.
// category: charts
// tags: stacked bar, storage, usage, breakdown, budget, proportion, poll
// use: Storage or budget in little vertical space.
// avoid: There are more than six parts.
// a11y: The legend shows every name and amount as text.
// motion: Parts resize together with one spring, so the bar never shows gaps.
// ---

import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

const SLIDE = { mass: 1, stiffness: 120, damping: 22 };

export interface SplitBarProps {
  /** Amounts by name. Group small parts as "Other" to keep six or fewer. */
  parts: Record<string, number>;
  /** The full width. Defaults to the sum of parts, which leaves no rest. */
  total?: number;
  /** Turns an amount into text. */
  formatValue?: (value: number) => string;
  /** Part colors. Defaults to the theme's series. */
  colors?: string[];
  /** Thickness. */
  height?: number;
  style?: StyleProp<ViewStyle>;
}

function Part({ share, color }: { share: number; color: string }) {
  const t = useSpring(share, { from: 0, spring: SLIDE });
  const width = useAnimatedStyle(() => ({ width: `${Math.min(1, Math.max(0, t.value)) * 100}%` }));
  return (
    <Animated.View style={[styles.part, width]}>
      <View style={[styles.fill, { backgroundColor: color }]} />
    </Animated.View>
  );
}

/**
 * A bar that shows how a total is divided.
 *
 * ```tsx
 * <SplitBar
 *   total={128}
 *   formatValue={(gb) => `${Math.round(gb)} GB`}
 *   parts={{ Photos: 48, Apps: 31, Music: 12 }}
 * />
 * ```
 */
export function SplitBar({ parts, total, formatValue, colors, height = 22, style }: SplitBarProps) {
  const theme = useNiHiTheme();
  const palette = colors ?? theme.series;
  const entries = Object.entries(parts);
  const sum = entries.reduce((a, [, b]) => a + b, 0);
  const whole = total ?? sum;
  return (
    <View style={[styles.column, style]}>
      <View
        style={[styles.bar, { height, backgroundColor: theme.fill }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {entries.map(([name, value], i) => (
          <Part key={name} share={whole === 0 ? 0 : value / whole} color={palette[i % palette.length]} />
        ))}
      </View>
      <View style={styles.legend}>
        {entries.map(([name, value], i) => {
          const amount = formatValue?.(value) ?? `${Math.round(value)}`;
          return (
            <View key={name} style={styles.item} accessible accessibilityLabel={`${name} ${amount}`}>
              <View style={[styles.swatch, { backgroundColor: palette[i % palette.length] }]} />
              <Text style={[styles.text, { color: theme.onSurface }]}>
                {`${name} `}
                <Text style={{ color: theme.muted }}>{amount}</Text>
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: 'stretch', gap: 14 },
  bar: { flexDirection: 'row', borderRadius: 7, overflow: 'hidden' },
  part: { paddingEnd: 2 },
  fill: { flex: 1 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  swatch: { width: 11, height: 11, borderRadius: 3.5 },
  text: { fontSize: 15, lineHeight: 15 * 1.45, flexShrink: 1 },
});
