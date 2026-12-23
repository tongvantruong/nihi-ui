// ---nihi
// title: Activity Heatmap
// description: A calendar of small squares whose shade shows how much happened each day, filling in as a wave.
// category: charts
// tags: heatmap, contributions, streak, habit, calendar, github, activity
// use: Habits, workouts or contributions over weeks and months.
// avoid: Exact numbers matter more than the pattern. Use Bar Chart.
// a11y: Read as a summary with the total and the best day. Tapping a square shows its value as text.
// motion: Squares appear diagonally from the first week to the last.
// ---

import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { runOnJS, useAnimatedReaction } from 'react-native-reanimated';
import Svg, { Rect } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

const WAVE = { mass: 1, stiffness: 22, damping: 9.5 };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface ActivityHeatmapProps {
  /** Day of the first value. The first row is Monday. */
  start: Date;
  /** One amount per day. */
  values: number[];
  /** Follows an amount in text, such as "minutes". */
  unit?: string;
  /** Color of the busiest days. Defaults to the first theme series color. */
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/** Four steps of one hue, plus empty. */
function Shade({ level, color, empty }: { level: number; color: string; empty: string }) {
  return (
    <View
      style={[
        styles.key,
        level === 0 ? { backgroundColor: empty } : { backgroundColor: color, opacity: 0.1 + 0.225 * level },
      ]}
    />
  );
}

/**
 * One square per day, one column per week.
 *
 * ```tsx
 * <ActivityHeatmap
 *   start={new Date(2026, 8, 7)}
 *   values={minutesPerDay}
 *   unit="minutes"
 * />
 * ```
 */
export function ActivityHeatmap({ start, values, unit = '', color, style }: ActivityHeatmapProps) {
  const theme = useNiHiTheme();
  const ink = color ?? theme.series[0];
  const [picked, setPicked] = useState<number | null>(null);
  const [available, setAvailable] = useState(0);
  const [t, setT] = useState(0);
  const wave = useSpring(1, { from: 0, spring: WAVE });
  useAnimatedReaction(
    () => wave.value,
    (next, previous) => {
      if (next !== previous) runOnJS(setT)(next);
    },
  );

  // getDay() counts from Sunday; the first row is Monday.
  const skipped = (start.getDay() + 6) % 7;
  const weeks = Math.ceil((values.length + skipped) / 7);
  const best = values.length === 0 ? 0 : Math.max(...values);
  const total = values.reduce((sum, value) => sum + value, 0);
  const cell = Math.min(22, available / Math.max(weeks, 1));

  const describe = (day: number) => {
    // Built from parts, so daylight saving never shifts a day.
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + day);
    return `${date.getDate()} ${MONTHS[date.getMonth()]}: ${values[day]} ${unit}`;
  };

  const onTap = (e: GestureResponderEvent) => {
    if (cell <= 0) return;
    const { locationX, locationY } = e.nativeEvent;
    const day = Math.floor(locationX / cell) * 7 + Math.floor(locationY / cell) - skipped;
    setPicked(day >= 0 && day < values.length ? day : null);
  };

  const radius = cell * 0.24;
  const squares = values.map((value, i) => {
    const week = Math.floor((i + skipped) / 7);
    const day = (i + skipped) % 7;
    const turn = (week + day * 0.5) / (weeks + 3);
    const shown = Math.min(1, Math.max(0, (t * 1.5 - turn) * 3));
    if (shown === 0) return null;
    const level = value === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((value / best) * 4)));
    const side = Math.max(0, (cell - 2) * shown);
    const x = (week + 0.5) * cell - side / 2;
    const y = (day + 0.5) * cell - side / 2;
    return (
      <Rect
        key={i}
        x={x}
        y={y}
        width={side}
        height={side}
        rx={Math.min(radius, side / 2)}
        fill={level === 0 ? theme.fill : ink}
        fillOpacity={level === 0 ? 1 : 0.1 + 0.225 * level}
        stroke={i === picked ? theme.onSurface : undefined}
        strokeWidth={i === picked ? 2 : 0}
      />
    );
  });

  return (
    <View
      style={[styles.column, style]}
      onLayout={(e: LayoutChangeEvent) => setAvailable(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={`${total} ${unit} in ${weeks} weeks${best > 0 ? `, most on ${describe(values.indexOf(best))}` : ''}`}
    >
      {cell > 0 && (
        <Pressable onPressIn={onTap} style={{ width: cell * weeks, height: cell * 7 }}>
          <Svg width={cell * weeks} height={cell * 7} pointerEvents="none">
            {squares}
          </Svg>
        </Pressable>
      )}
      {picked != null ? (
        <Text style={[styles.picked, { color: theme.onSurface }]}>{describe(picked)}</Text>
      ) : (
        <View style={styles.legend}>
          <Text style={[styles.legendText, { color: theme.muted }]}>Less </Text>
          {[0, 1, 2, 3, 4].map((level) => (
            <Shade key={level} level={level} color={ink} empty={theme.fill} />
          ))}
          <Text style={[styles.legendText, { color: theme.muted }]}> More</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: 'stretch', alignItems: 'flex-start', gap: 12 },
  picked: { fontSize: 15, lineHeight: 15 * 1.45 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  legendText: { fontSize: 14, lineHeight: 14 * 1.45 },
  key: { width: 13, height: 13, borderRadius: 3.5 },
});
