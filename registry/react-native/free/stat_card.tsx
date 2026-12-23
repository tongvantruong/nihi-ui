// ---nihi
// title: Stat Card
// description: One key figure that counts up, with its change against the last period and a small trend line.
// category: display
// tags: stat, metric, kpi, dashboard, card, trend, number, revenue
// use: The two to four figures that matter most on a dashboard.
// avoid: People need to read exact values over time. Use Spring Line Chart.
// a11y: Read as one sentence with the value and its change.
// motion: The figure counts up once while the trend line draws itself.
// ---

import { useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { runOnJS, useAnimatedReaction } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Sparkline } from './sparkline';
import { useSpring } from './spring_builder';

const COUNT = { mass: 1, stiffness: 70, damping: 17 };
const ARROW =
  'M13 19V7.83l4.88 4.88c.39.39 1.03.39 1.42 0 .39-.39.39-1.02 0-1.41l-6.59-6.59a.996.996 0 0 0-1.41 0l-6.6 6.58a.996.996 0 1 0 1.41 1.41L11 7.83V19c0 .55.45 1 1 1s1-.45 1-1z';

export interface StatCardProps {
  /** What is measured. */
  label: string;
  /** The figure. */
  value: number;
  /** Turns the figure into text. Defaults to a whole number with commas. */
  format?: (value: number) => string;
  /** Relative change, where 0.12 means 12% more. */
  change?: number;
  /** What the change is compared with. */
  changeLabel?: string;
  /** Recent values, oldest first. */
  trend?: number[];
  /** Draws a rise as bad news, as for waiting times. */
  lowerIsBetter?: boolean;
  style?: StyleProp<ViewStyle>;
}

const whole = (value: number) => `${Math.round(value)}`.replace(/\B(?=(\d{3})+$)/g, ',');

/**
 * A figure with its trend.
 *
 * ```tsx
 * <StatCard
 *   label="Orders today"
 *   value={1284}
 *   change={0.12}
 *   trend={ordersPerHour}
 * />
 * ```
 */
export function StatCard({
  label,
  value,
  format,
  change,
  changeLabel = 'against last week',
  trend,
  lowerIsBetter = false,
  style,
}: StatCardProps) {
  const theme = useNiHiTheme();
  const text = format ?? whole;
  const counted = useSpring(value, { from: 0, spring: COUNT });
  const [shown, setShown] = useState(0);
  useAnimatedReaction(
    () => counted.value,
    (next, previous) => {
      if (next !== previous) runOnJS(setShown)(next);
    },
  );

  const up = (change ?? 0) >= 0;
  const color = change === 0 ? theme.muted : up !== lowerIsBetter ? theme.success : theme.danger;
  const percent = change == null ? '' : `${Math.round(Math.abs(change) * 100)}%`;
  const sentence = [
    `${label}: ${text(value)}`,
    ...(change != null ? [`${up ? 'up' : 'down'} ${percent} ${changeLabel}`] : []),
  ].join(', ');

  return (
    <View
      accessible
      accessibilityLabel={sentence}
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderRadius: theme.radiusMedium, borderColor: theme.line },
        style,
      ]}
    >
      <Text style={[styles.label, { color: theme.muted }]}>{label}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.figure, { color: theme.onSurface }]}>
        {text(shown)}
      </Text>
      {change != null && (
        <View style={styles.change}>
          <Svg width={16} height={16} viewBox="0 0 24 24" style={up ? undefined : styles.down}>
            <Path fill={color} d={ARROW} />
          </Svg>
          <Text style={[styles.percent, { color }]}>{` ${percent} `}</Text>
          <Text style={[styles.label, { color: theme.muted }]}>{changeLabel}</Text>
        </View>
      )}
      {trend != null && (
        <View style={styles.trend}>
          <Sparkline values={trend} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 20, borderWidth: 1 },
  label: { fontSize: 15, lineHeight: 15 * 1.45 },
  figure: {
    marginTop: 4,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -1.4,
    fontWeight: '500',
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  change: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  down: { transform: [{ rotate: '180deg' }] },
  percent: { fontSize: 15, lineHeight: 15 * 1.45, fontWeight: '600' },
  trend: { marginTop: 16, height: 52 },
});
