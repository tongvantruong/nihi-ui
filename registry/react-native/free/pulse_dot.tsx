// ---nihi
// title: Pulse Dot
// description: A dot that sends out rings, for things that are live right now.
// category: display
// tags: live, pulse, recording, status, realtime, beacon, location
// use: A live stream, a recording or the current position on a map.
// avoid: Several things on the screen would pulse at once.
// a11y: Read as its label, such as "Live".
// motion: Two rings grow and fade every two seconds. Reduced motion shows one still ring.
// ---

import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
/** A CSS-style cubic Bézier curve at t, as Flutter's Cubic curves. Runs on either thread. */
function cubic(x1: number, y1: number, x2: number, y2: number, t: number): number {
  'worklet';
  const at = (s: number, a: number, b: number) => 3 * a * s * (1 - s) * (1 - s) + 3 * b * s * s * (1 - s) + s * s * s;
  let lo = 0;
  let hi = 1;
  let s = t;
  for (let i = 0; i < 24; i++) {
    const x = at(s, x1, x2);
    if (Math.abs(x - t) < 1e-5) break;
    if (x < t) lo = s;
    else hi = s;
    s = (lo + hi) / 2;
  }
  return at(s, y1, y2);
}

export interface PulseDotProps {
  /** What is live, read by screen readers. */
  accessibilityLabel: string;
  /** Defaults to the theme's danger color. */
  color?: string;
  /** Diameter of the dot. Its rings reach three times as far. */
  size?: number;
}

/**
 * A pulsing dot.
 *
 * ```tsx
 * <PulseDot accessibilityLabel="Live" />
 * ```
 */
export function PulseDot({ accessibilityLabel, color, size = 12 }: PulseDotProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const pulse = useSharedValue(0);
  const fill = color ?? theme.danger;
  const box = size * 3;

  useEffect(() => {
    if (still) return;
    pulse.value = 0;
    pulse.value = withRepeat(withTiming(1, { duration: 2000, easing: Easing.linear }), -1);
    return () => cancelAnimation(pulse);
  }, [still]);

  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={{ width: box, height: box }}>
      <Svg width={box} height={box}>
        {still ? (
          <Ring pulse={pulse} phase={0} fixed={0.35} size={size} color={fill} />
        ) : (
          <>
            <Ring pulse={pulse} phase={0} size={size} color={fill} />
            <Ring pulse={pulse} phase={0.5} size={size} color={fill} />
          </>
        )}
        <Circle cx={box / 2} cy={box / 2} r={size / 2} fill={fill} />
      </Svg>
    </View>
  );
}

function Ring({
  pulse,
  phase,
  fixed,
  size,
  color,
}: {
  pulse: SharedValue<number>;
  phase: number;
  fixed?: number;
  size: number;
  color: string;
}) {
  const props = useAnimatedProps(() => {
    const t = fixed ?? (pulse.value + phase) % 1;
    return { r: (size / 2) * (1 + 2 * cubic(0, 0, 0.58, 1, t)), fillOpacity: 0.35 * (1 - t) };
  });
  return <AnimatedCircle cx={size * 1.5} cy={size * 1.5} fill={color} animatedProps={props} />;
}
