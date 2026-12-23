// ---nihi
// title: Bar Chart
// description: Bars that grow one after another and show their exact value when touched.
// category: charts
// tags: bar chart, column chart, compare, statistics, weekly, analytics
// use: Comparing up to about twelve amounts, such as days of a week.
// avoid: The values are a trend over many points. Use Spring Line Chart.
// keys: Arrow Left or Right = Moves between bars
// a11y: One adjustable control that reads each bar's name and value.
// motion: Bars rise in a wave and spring to new values. The touched bar keeps its color while the others fade.
// ---

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  I18nManager,
  Platform,
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

const RISE = { mass: 1, stiffness: 170, damping: 18 };

export interface BarChartProps {
  /** Amounts by label, in reading order. Values must not be negative. */
  values: Record<string, number>;
  /** What the chart shows, read by screen readers. */
  accessibilityLabel: string;
  /** Turns an amount into text. */
  formatValue?: (value: number) => string;
  /** Bar color. Defaults to the first color of the theme's series. */
  color?: string;
  /** Total height. */
  height?: number;
  style?: StyleProp<ViewStyle>;
}

/** Fades its children to `opacity` over `duration` milliseconds. */
function Fade({
  opacity,
  duration,
  style,
  children,
}: {
  opacity: number;
  duration: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const shown = useSharedValue(opacity);
  useEffect(() => {
    shown.value = withTiming(opacity, { duration });
  }, [opacity, duration, shown]);
  const animated = useAnimatedStyle(() => ({ opacity: shown.value }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

function Bar({ share, index, faded, color }: { share: number; index: number; faded: boolean; color: string }) {
  const t = useSpring(share, { from: 0, delay: 35 * index, spring: RISE });
  const grow = useAnimatedStyle(() => ({ height: `${Math.min(1, Math.max(0, t.value)) * 100}%` }));
  return (
    <View style={styles.barArea}>
      <Animated.View style={[styles.barBox, grow]}>
        <Fade opacity={faded ? 0.35 : 1} duration={160} style={styles.fill}>
          <View style={[styles.bar, { backgroundColor: color }]} />
        </Fade>
      </Animated.View>
    </View>
  );
}

/**
 * Vertical bars with labels under them.
 *
 * ```tsx
 * <BarChart
 *   accessibilityLabel="Steps this week"
 *   values={{ Mon: 6200, Tue: 8100, Wed: 4300 }}
 * />
 * ```
 */
export function BarChart({
  values: amounts,
  accessibilityLabel,
  formatValue,
  color,
  height = 220,
  style,
}: BarChartProps) {
  const theme = useNiHiTheme();
  const [picked, setPicked] = useState<number | null>(null);
  const width = useRef(0);
  const labels = Object.keys(amounts);
  const values = Object.values(amounts);
  if (values.length === 0) return <View style={[{ height }, style]} />;

  const text = (value: number) => formatValue?.(value) ?? `${Math.round(value)}`;
  const top = Math.max(Math.max(...values), 1e-9);
  const ink = color ?? theme.series[0];
  const read = (i: number) => `${labels[i]}, ${text(values[i])}`;
  const rtl = I18nManager.isRTL;

  const pick = (index: number | null) => {
    if (index === picked) return;
    if (index != null && theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    setPicked(index);
  };
  const move = (by: number) => pick(Math.min(values.length - 1, Math.max(0, (picked ?? -1) + by)));
  const indexAt = (x: number) => {
    const slot = width.current / values.length;
    if (slot <= 0) return 0;
    const i = Math.min(values.length - 1, Math.max(0, Math.floor(x / slot)));
    return rtl ? values.length - 1 - i : i;
  };
  const at = picked ?? 0;

  return (
    <View
      style={[styles.root, { height }, style]}
      onLayout={(e) => {
        width.current = e.nativeEvent.layout.width;
      }}
      accessible
      focusable
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: read(at) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e: AccessibilityActionEvent) => move(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      onFocus={() => pick(picked ?? 0)}
      onBlur={() => pick(null)}
      onKeyDown={(e) => {
        const key = e.nativeEvent.key;
        const by = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0;
        if (by !== 0) move(rtl ? -by : by);
      }}
      // The chart itself takes touches, so locations are relative to it.
      pointerEvents="box-only"
      onStartShouldSetResponder={() => true}
      onResponderGrant={(e) => pick(indexAt(e.nativeEvent.locationX))}
      onResponderMove={(e) => pick(indexAt(e.nativeEvent.locationX))}
      onPointerMove={(e) => {
        if (e.nativeEvent.pointerType === 'mouse') pick(indexAt(e.nativeEvent.offsetX));
      }}
      onPointerLeave={(e) => {
        if (e.nativeEvent.pointerType === 'mouse') pick(null);
      }}
    >
      <View style={styles.row}>
        {values.map((value, i) => {
          const here = picked === i;
          return (
            <View key={labels[i]} style={styles.slot}>
              <Fade opacity={here ? 1 : 0} duration={120} style={styles.valueBox}>
                <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.value, { color: theme.onSurface }]}>
                  {text(value)}
                </Text>
              </Fade>
              <Bar share={value / top} index={i} faded={picked != null && !here} color={ink} />
              <View style={[styles.baseline, { backgroundColor: theme.line }]} />
              <View style={styles.labelBox}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[styles.label, { color: here ? theme.onSurface : theme.muted }]}
                >
                  {labels[i]}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: 'stretch' },
  row: { flex: 1, flexDirection: 'row' },
  slot: { flex: 1 },
  valueBox: { height: 26, alignItems: 'center', marginHorizontal: -36 },
  value: { fontSize: 14, lineHeight: 14 * 1.45, fontWeight: '600' },
  barArea: { flex: 1, justifyContent: 'flex-end' },
  barBox: { width: '100%' },
  fill: { flex: 1, alignItems: 'center' },
  bar: { flex: 1, width: 24, marginHorizontal: 1, borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  baseline: { height: 1 },
  labelBox: { height: 28, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, lineHeight: 14 * 1.45 },
});
