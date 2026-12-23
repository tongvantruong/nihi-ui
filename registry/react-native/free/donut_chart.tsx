// ---nihi
// title: Donut Chart
// description: A ring of shares that opens clockwise, with a legend that highlights its part when tapped.
// category: charts
// tags: donut, pie, share, budget, storage, percentage, breakdown
// use: Two to six parts of one whole, such as a budget.
// avoid: The parts are close in size and must be compared. Use Bar Chart.
// keys: Tab = Moves through the legend | Enter or Space = Highlights that part
// a11y: The legend holds every name, value and share as text.
// motion: The ring opens once. A picked part grows outward.
// ---

import { useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { runOnJS, useAnimatedReaction } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

const OPEN = { mass: 1, stiffness: 60, damping: 15 };

export interface DonutChartProps {
  /** Amounts by name, largest first. Use at most six parts and group the rest as "Other". */
  parts: Record<string, number>;
  /** Text under the total in the middle. */
  centerLabel?: string;
  /** Turns an amount into text. */
  formatValue?: (value: number) => string;
  /** Part colors. Defaults to the theme's series. */
  colors?: string[];
  /** Diameter of the ring. */
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** An SVG arc of `sweep` radians from `start`, clockwise. */
function arc(c: number, r: number, start: number, sweep: number): string {
  const end = start + sweep;
  return (
    `M${c + r * Math.cos(start)} ${c + r * Math.sin(start)} ` +
    `A${r} ${r} 0 ${sweep > Math.PI ? 1 : 0} 1 ${c + r * Math.cos(end)} ${c + r * Math.sin(end)}`
  );
}

/**
 * Parts of a whole.
 *
 * ```tsx
 * <DonutChart
 *   centerLabel="Spent"
 *   formatValue={(value) => `€${Math.round(value)}`}
 *   parts={{ Rent: 820, Food: 340, Travel: 190 }}
 * />
 * ```
 */
export function DonutChart({ parts, centerLabel = 'Total', formatValue, colors, size = 170, style }: DonutChartProps) {
  const theme = useNiHiTheme();
  const palette = colors ?? theme.series;
  const [picked, setPicked] = useState<number | null>(null);
  const [frame, setFrame] = useState({ open: 0, grow: 0 });
  const opening = useSpring(1, { from: 0, spring: OPEN });
  const growing = useSpring(picked == null ? 0 : 1, { spring: theme.bouncy });
  useAnimatedReaction(
    () => ({ open: Math.min(1, Math.max(0, opening.value)), grow: growing.value }),
    (next, previous) => {
      if (next.open !== previous?.open || next.grow !== previous?.grow) runOnJS(setFrame)(next);
    },
  );

  const text = (value: number) => formatValue?.(value) ?? `${Math.round(value)}`;
  const entries = Object.entries(parts);
  const total = entries.reduce((sum, [, value]) => sum + value, 0);

  const width = size * 0.13;
  const radius = size / 2 - (width / 2 + 6);
  // Two pixels of surface between neighbors.
  const gap = entries.length < 2 ? 0 : 2 / radius;
  let angle = -Math.PI / 2;
  const arcs = entries.map(([name, value], i) => {
    const share = total === 0 ? 0 : value / total;
    const sweep = share * Math.PI * 2 * frame.open;
    const here = picked === i;
    const start = angle;
    angle += sweep;
    const drawn = Math.max(0, sweep - gap);
    if (drawn <= 0) return null;
    return (
      <Path
        key={name}
        d={arc(size / 2, radius, start + gap / 2, Math.min(drawn, Math.PI * 2 - 1e-4))}
        stroke={palette[i % palette.length]}
        strokeOpacity={picked == null || here ? 1 : 1 - 0.65 * Math.min(1, Math.max(0, frame.grow))}
        strokeWidth={Math.max(0, width + (here ? 8 * frame.grow : 0))}
        fill="none"
      />
    );
  });

  return (
    <View style={[styles.wrap, style]}>
      <View
        style={[styles.center, { width: size, height: size }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          {arcs}
        </Svg>
        <View style={[styles.middle, { width: size * 0.54 }]}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.total, { color: theme.onSurface }]}>
            {text(picked == null ? total : entries[picked][1])}
          </Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.caption, { color: theme.muted }]}>
            {picked == null ? centerLabel : entries[picked][0]}
          </Text>
        </View>
      </View>
      <View style={styles.legend}>
        {entries.map(([name, value], i) => (
          <Pressable
            key={name}
            onPress={() => setPicked(picked === i ? null : i)}
            accessibilityLabel={`${name}, ${text(value)}, ${total === 0 ? 0 : Math.round((value / total) * 100)}%`}
            accessibilityState={{ selected: picked === i }}
            radius={10}
            scale={0.98}
          >
            <View style={[styles.item, picked === i && { backgroundColor: theme.fill }]}>
              <View style={[styles.swatch, { backgroundColor: palette[i % palette.length] }]} />
              <Text style={[styles.name, { color: theme.onSurface }]}>{name}</Text>
              <Text style={[styles.amount, { color: theme.muted }]}>{text(value)}</Text>
            </View>
          </Pressable>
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
    columnGap: 24,
    rowGap: 20,
  },
  center: { alignItems: 'center', justifyContent: 'center' },
  middle: { alignItems: 'center' },
  total: { fontSize: 26, lineHeight: 26 * 1.2, letterSpacing: -0.6, fontWeight: '500' },
  caption: { fontSize: 14, lineHeight: 14 * 1.45 },
  legend: { width: 190, maxWidth: '100%' },
  item: {
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  swatch: { width: 12, height: 12, borderRadius: 4 },
  name: { flex: 1, fontSize: 15, lineHeight: 15 * 1.45 },
  amount: { fontSize: 15, lineHeight: 15 * 1.45 },
});
