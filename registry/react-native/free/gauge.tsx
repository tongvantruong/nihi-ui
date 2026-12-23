// ---nihi
// title: Gauge
// description: A half circle with a needle that swings to its value and overshoots a little, over colored zones.
// category: charts
// tags: gauge, meter, speed, score, credit score, needle, dashboard
// use: One value with a good and a bad range, such as a credit score.
// avoid: The value has no ranges. Use Progress Ring.
// a11y: Read as the label, the value and the name of its zone.
// motion: The needle swings with a light, bouncy spring.
// ---

import { useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { runOnJS, useAnimatedReaction } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

const SWING = { mass: 1, stiffness: 90, damping: 9 };
const THICKNESS = 16;

/** A range of a Gauge. */
export interface GaugeZone {
  /** Where the zone ends, from 0 to 1. */
  until: number;
  /** Its name, such as "Good". */
  label: string;
  /** Its color. */
  color: string;
}

export interface GaugeProps {
  /** From 0 to 1. */
  value: number;
  /** What is measured. */
  label: string;
  /** Text under the needle. Defaults to a percentage. */
  display?: string;
  /** The ranges, in order. Defaults to low, fair and good. */
  zones?: GaugeZone[];
  /** Total width. */
  width?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * A meter with a needle.
 *
 * ```tsx
 * <Gauge value={0.72} label="Sleep score" display="72" />
 * ```
 */
export function Gauge({ value, label, display, zones: given, width = 250, style }: GaugeProps) {
  const theme = useNiHiTheme();
  const swing = useSpring(Math.min(1, Math.max(0, value)), { from: 0, spring: SWING });
  const [t, setT] = useState(0);
  useAnimatedReaction(
    () => Math.min(1.03, Math.max(-0.03, swing.value)),
    (next, previous) => {
      if (next !== previous) runOnJS(setT)(next);
    },
  );

  const zones = given ?? [
    { until: 0.34, label: 'Low', color: theme.danger },
    { until: 0.67, label: 'Fair', color: theme.warning },
    { until: 1, label: 'Good', color: theme.success },
  ];
  const zone = zones.find((z) => value <= z.until) ?? zones[zones.length - 1];
  const text = display ?? `${Math.round(value * 100)}%`;

  const height = width / 2 + 12;
  const cx = width / 2;
  const cy = height - 12;
  const radius = width / 2 - THICKNESS / 2;
  const gap = 3 / radius;
  const point = (angle: number, r: number) => ({ x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) });
  let from = 0;
  const arcs = zones.map((z) => {
    const start = Math.PI * (1 + from) + (from === 0 ? 0 : gap / 2);
    const sweep = Math.PI * (z.until - from) - gap / 2;
    from = z.until;
    if (sweep <= 0) return null;
    const a = point(start, radius);
    const b = point(start + sweep, radius);
    return (
      <Path
        key={z.label}
        d={`M${a.x} ${a.y} A${radius} ${radius} 0 0 1 ${b.x} ${b.y}`}
        stroke={z.color}
        strokeWidth={THICKNESS}
        fill="none"
      />
    );
  });
  const angle = Math.PI * (1 + t);
  const tip = point(angle, radius - 18);
  const side = { x: 5 * Math.cos(angle + Math.PI / 2), y: 5 * Math.sin(angle + Math.PI / 2) };

  return (
    <View
      style={[styles.column, style]}
      accessible
      accessibilityLabel={label}
      accessibilityValue={{ text: `${text}, ${zone.label}` }}
    >
      <Svg width={width} height={height}>
        {arcs}
        <Path
          d={`M${cx + side.x} ${cy + side.y} L${tip.x} ${tip.y} L${cx - side.x} ${cy - side.y} Z`}
          fill={theme.onSurface}
        />
        <Circle cx={cx} cy={cy} r={10} fill={theme.onSurface} />
        <Circle cx={cx} cy={cy} r={4} fill={theme.surface} />
      </Svg>
      <Text style={[styles.value, { color: theme.onSurface }]}>{text}</Text>
      <Text style={[styles.zone, { color: theme.muted }]}>{`${label}: ${zone.label}`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { alignItems: 'center' },
  value: { marginTop: 10, fontSize: 34, lineHeight: 34 * 1.1, letterSpacing: -1, fontWeight: '500' },
  zone: { fontSize: 15, lineHeight: 15 * 1.5, textAlign: 'center' },
});
