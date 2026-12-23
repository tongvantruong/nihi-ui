// ---nihi
// title: Streak Flame
// description: A habit streak counter with a flame that grows and flickers as the count rises, and cools to a grey ember at zero.
// category: display
// tags: streak, habit, flame, fire, counter, gamification, days, motivation
// use: Showing how many days in a row someone kept a habit.
// avoid: Missing a day has a real cost. A flame going out can feel like a punishment.
// a11y: Reads as one element, such as "Streak, 12 days". The flame itself is decoration.
// motion: The flame springs taller with the count and flickers faster, sparks fly when it goes up, and the number rolls. Reduced motion keeps the flame still and the number plain.
// ---

import { useEffect, useId, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { RollingNumber } from './rolling_number';
import { useSpring } from './spring_builder';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

export interface StreakFlameProps {
  /** The streak. 0 shows a cold ember. */
  count: number;
  /** Shown under the number, such as "days in a row". */
  label?: string;
  /** What the count means, read by screen readers before it. Defaults to "Streak". */
  accessibilityLabel?: string;
  /** Width and height of the flame. Defaults to 120. */
  size?: number;
  /** Outer flame color. Defaults to the theme's second series color, an orange. */
  color?: string;
  /** Inner flame color. Defaults to the theme's fourth series color, a yellow. */
  coreColor?: string;
}

/** How big the flame gets for a count, from 0 to 1. It grows quickly at first, then more and more slowly. */
export function streakHeat(count: number): number {
  return count <= 0 ? 0 : 0.35 + 0.65 * (1 - Math.exp(-count / 12));
}

/** The flame's measurements for a size, heat and time, the same math as the Flutter painter. */
function geometry(s: number, heat: number, t: number) {
  'worklet';
  const i = Math.min(1.2, Math.max(0, heat));
  const base = s * 0.96;
  const r = s * 0.2 * (0.75 + 0.25 * i);
  const jitter = 1 + 0.06 * i * Math.sin(t * (9 + 6 * i));
  const h = (2 * r + (s * 0.9 - 2 * r) * i) * jitter;
  const sway = r * i * (0.3 * Math.sin(t * (5 + 4 * i)) + 0.12 * Math.sin(t * 13.7));
  const warm = Math.min(1, Math.max(0, i * 3));
  return { base, r, h, sway, warm };
}

/** A teardrop standing on a circle of radius r at the bottom, its tip h above the base and leaning by sway. */
function flame(cx: number, base: number, r: number, h: number, sway: number): string {
  'worklet';
  const tx = cx + sway;
  const ty = base - h;
  return (
    `M${tx} ${ty}` +
    `C${cx + sway * 0.5 + r * 0.25} ${base - h * 0.72} ${cx + r} ${base - h * 0.5} ${cx + r} ${base - r}` +
    `A${r} ${r} 0 0 1 ${cx - r} ${base - r}` +
    `C${cx - r} ${base - h * 0.5} ${cx + sway * 0.5 - r * 0.25} ${base - h * 0.72} ${tx} ${ty}Z`
  );
}

/**
 * A flame with a streak count under it.
 *
 * ```tsx
 * <StreakFlame count={habit.streak} label="days in a row" />
 * ```
 */
export function StreakFlame({
  count,
  label,
  accessibilityLabel = 'Streak',
  size = 120,
  color,
  coreColor,
}: StreakFlameProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const outer = color ?? theme.series[1];
  const core = coreColor ?? theme.series[3];
  const heat = useSpring(streakHeat(count), { spring: theme.bouncy });
  const time = useSharedValue(0);
  const burst = useSharedValue(1);
  const last = useRef(count);
  const run = count > 0 && !still;

  const frame = useFrameCallback((info) => {
    'worklet';
    time.value += (info.timeSincePreviousFrame ?? 0) / 1000;
  }, false);

  useEffect(() => {
    frame.setActive(run);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  useEffect(() => {
    if (count > last.current && !still) {
      burst.value = 0;
      burst.value = withTiming(1, { duration: 650 });
    }
    last.current = count;
  }, [count, still, burst]);

  const id = `nihi-flame-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const cx = size / 2;

  const glow = useAnimatedProps(() => {
    const g = geometry(size, heat.value, time.value);
    return { cy: g.base - g.h * 0.4, r: g.h * 0.7, opacity: g.warm };
  });
  const ember = useAnimatedProps(() => {
    const g = geometry(size, heat.value, time.value);
    return { d: flame(cx, g.base, g.r, g.h, g.sway) };
  });
  const body = useAnimatedProps(() => {
    const g = geometry(size, heat.value, time.value);
    return { d: flame(cx, g.base, g.r, g.h, g.sway), fillOpacity: g.warm };
  });
  const heart = useAnimatedProps(() => {
    const g = geometry(size, heat.value, time.value);
    return { d: flame(cx, g.base - g.r * 0.15, g.r * 0.55, g.h * 0.58, g.sway * 1.4), fillOpacity: g.warm };
  });

  const unit = label == null ? '' : ` ${label}`;
  const number = [
    styles.number,
    { color: count === 0 ? theme.muted : theme.onSurface, fontSize: size * 0.3, lineHeight: size * 0.33 },
  ];

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: `${count}${unit}` }}
      accessibilityLiveRegion="polite"
      style={styles.column}
    >
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.column}>
        <Svg width={size} height={size}>
          <Defs>
            <RadialGradient id={id} cx="50%" cy="50%" r="50%">
              <Stop offset={0} stopColor={outer} stopOpacity={0.3} />
              <Stop offset={1} stopColor={outer} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <AnimatedCircle cx={cx} fill={`url(#${id})`} animatedProps={glow} />
          <AnimatedPath fill={theme.track} animatedProps={ember} />
          <AnimatedPath fill={outer} animatedProps={body} />
          <AnimatedPath fill={core} animatedProps={heart} />
          {Array.from({ length: 8 }, (_, k) => (
            <Spark key={k} index={k} size={size} heat={heat} time={time} burst={burst} color={core} />
          ))}
        </Svg>
        {still ? <Text style={number}>{count}</Text> : <RollingNumber value={count} style={number} />}
        {label != null && <Text style={[styles.label, { color: theme.muted }]}>{label}</Text>}
      </View>
    </View>
  );
}

/** One spark of the burst, flying up and out from the middle of the flame. */
function Spark({
  index: k,
  size,
  heat,
  time,
  burst,
  color,
}: {
  index: number;
  size: number;
  heat: SharedValue<number>;
  time: SharedValue<number>;
  burst: SharedValue<number>;
  color: string;
}) {
  const angle = -Math.PI / 2 + (k - 3.5) * 0.38;
  const props = useAnimatedProps(() => {
    const g = geometry(size, heat.value, time.value);
    const p = burst.value;
    const d = size * (0.15 + 0.35 * p);
    return {
      cx: size / 2 + Math.cos(angle) * d,
      cy: g.base - g.h * 0.55 + Math.sin(angle) * d,
      opacity: p < 1 ? 1 - p : 0,
    };
  });
  return <AnimatedCircle r={k % 2 === 0 ? 3 : 2} fill={color} animatedProps={props} />;
}

const styles = StyleSheet.create({
  column: { alignItems: 'center', gap: 4 },
  number: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  label: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
