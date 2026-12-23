// ---nihi
// title: Progress Bar
// description: A bar that springs to every new value, or runs back and forth while the amount is unknown.
// category: display
// tags: progress, loading, upload, download, linear, percent
// use: Uploads, downloads and goals.
// avoid: The wait is short. Use Loading Dots.
// a11y: Announced as a progress bar with its percentage.
// motion: Catches up smoothly even when the value arrives in jumps.
// ---

import { useEffect, useState } from 'react';
import { I18nManager, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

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
/** Where the running bar rests when motion is reduced. */
const STILL = cubic(0.42, 0, 0.58, 1, 0.35);

export interface SpringProgressBarProps {
  /** From 0 to 1, or null while the amount is unknown. */
  value: number | null;
  /** What is in progress, read by screen readers. */
  accessibilityLabel: string;
  /** Thickness. */
  height?: number;
  /** Color of the filled part. Defaults to the theme's accent. */
  color?: string;
}

/**
 * A horizontal bar. Pass a null `value` while the amount is unknown.
 *
 * ```tsx
 * <SpringProgressBar value={sent / total} accessibilityLabel="Uploading video" />
 * ```
 */
export function SpringProgressBar({ value, accessibilityLabel, height = 10, color }: SpringProgressBarProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const clamped = value == null ? null : Math.min(1, Math.max(0, value));
  const shown = useSpring(clamped ?? 0, { from: 0 });
  const run = useSharedValue(STILL);
  const running = clamped == null && !still;

  useEffect(() => {
    if (!running) {
      cancelAnimation(run);
      run.value = STILL;
      return;
    }
    run.value = 0;
    run.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.bezier(0.42, 0, 0.58, 1) }), -1);
    return () => cancelAnimation(run);
  }, [running]);

  const unknown = clamped == null;
  const fill = useAnimatedStyle(() => {
    let from = 0;
    let to: number;
    if (unknown) {
      const t = run.value;
      from = t * 1.5 - 0.5;
      to = from + 0.2 + 0.5 * t * (1 - t) * 2;
    } else {
      to = Math.min(1, Math.max(0, shown.value));
    }
    if (to <= 0) return { opacity: 0, left: 0, width: 0 };
    const right = unknown ? width * to : Math.max(height, width * to);
    return { opacity: 1, left: width * from, width: right - width * from };
  });

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={
        clamped == null ? { text: 'In progress' } : { min: 0, max: 100, now: Math.round(clamped * 100) }
      }
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[
        styles.track,
        { height, borderRadius: height / 2, backgroundColor: theme.fill },
        I18nManager.isRTL && styles.mirrored,
      ]}
    >
      <Animated.View
        style={[styles.fill, { borderRadius: height / 2, backgroundColor: color ?? theme.accent }, fill]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { alignSelf: 'stretch', overflow: 'hidden' },
  mirrored: { transform: [{ scaleX: -1 }] },
  fill: { position: 'absolute', top: 0, bottom: 0 },
});
