// ---nihi
// title: Activity Rings
// description: Up to three nested rings that race to their goals and keep going past 100%.
// category: charts
// tags: rings, fitness, goals, health, watch, move, exercise, progress
// use: Two or three daily goals side by side.
// avoid: There is one goal. Use Progress Ring.
// a11y: The legend shows each goal's name and percentage as text.
// motion: Rings start one after another and settle with a small overshoot.
// ---

import { useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { runOnJS, useAnimatedReaction } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

const RACE = { mass: 1, stiffness: 50, damping: 11 };

export interface ActivityRingsProps {
  /** Progress by name, where 1 means reached. The first ring is outermost. At most three. */
  goals: Record<string, number>;
  /** Ring colors. Defaults to the theme's series. */
  colors?: string[];
  /** Diameter. */
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** An SVG arc of `sweep` radians from `start`, clockwise, on a circle. */
function arc(cx: number, cy: number, r: number, start: number, sweep: number): string {
  const end = start + sweep;
  const x0 = cx + r * Math.cos(start);
  const y0 = cy + r * Math.sin(start);
  const x1 = cx + r * Math.cos(end);
  const y1 = cy + r * Math.sin(end);
  return `M${x0} ${y0} A${r} ${r} 0 ${sweep > Math.PI ? 1 : 0} 1 ${x1} ${y1}`;
}

function Ring({
  goal,
  index,
  color,
  surface,
  size,
}: {
  goal: number;
  index: number;
  color: string;
  surface: string;
  size: number;
}) {
  const progress = useSpring(goal, { from: 0, delay: 120 * index, spring: RACE });
  const [t, setT] = useState(0);
  useAnimatedReaction(
    () => progress.value,
    (next, previous) => {
      if (next !== previous) runOnJS(setT)(next);
    },
  );

  const width = size * 0.115;
  const c = size / 2;
  const radius = size / 2 - width / 2 - index * (width + 3);
  const top = -Math.PI / 2;
  const cap = top + Math.PI * 2 * t;
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Circle cx={c} cy={c} r={radius} stroke={color} strokeOpacity={0.18} strokeWidth={width} fill="none" />
      {t > 0.002 && (
        <Path
          d={arc(c, c, radius, top, Math.PI * 2 * Math.min(t, 0.9999))}
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
          fill="none"
        />
      )}
      {t > 1 && (
        // Past the goal, an outlined cap keeps the overlap visible.
        <>
          <Circle cx={c + radius * Math.cos(cap)} cy={c + radius * Math.sin(cap)} r={width / 2 + 2} fill={surface} />
          <Path
            d={arc(c, c, radius, top, Math.PI * 2 * (t - 1))}
            stroke={color}
            strokeWidth={width}
            strokeLinecap="round"
            fill="none"
          />
        </>
      )}
    </Svg>
  );
}

/**
 * Nested progress rings with a legend.
 *
 * ```tsx
 * <ActivityRings goals={{ Move: 0.82, Exercise: 1.1, Stand: 0.5 }} />
 * ```
 */
export function ActivityRings({ goals, colors, size = 180, style }: ActivityRingsProps) {
  const theme = useNiHiTheme();
  const palette = colors ?? theme.series;
  const entries = Object.entries(goals).slice(0, 3);
  return (
    <View style={[styles.wrap, style]}>
      <View
        style={{ width: size, height: size }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {entries.map(([name, goal], i) => (
          <Ring key={name} goal={goal} index={i} color={palette[i]} surface={theme.surface} size={size} />
        ))}
      </View>
      <View
        style={styles.legend}
        accessible
        accessibilityLabel={entries.map(([name, goal]) => `${name} ${Math.round(goal * 100)}%`).join(', ')}
      >
        {entries.map(([name, goal], i) => (
          <View key={name} style={styles.item}>
            <View style={[styles.dot, { backgroundColor: palette[i] }]} />
            <Text style={[styles.text, { color: theme.onSurface }]}>{`${name} ${Math.round(goal * 100)}%`}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    columnGap: 28,
    rowGap: 16,
  },
  legend: { gap: 10, flexShrink: 1 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  text: { fontSize: 16, lineHeight: 16 * 1.45, flexShrink: 1 },
});
