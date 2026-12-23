// ---nihi
// title: Loading Dots
// description: Three dots that hop in a wave, for short waits inside buttons, bubbles and lists.
// category: display
// tags: loading, spinner, dots, typing, wait, indicator
// use: A wait of one to three seconds in a small space.
// avoid: You know how much is left. Use Progress Bar.
// a11y: Read as "Loading".
// motion: Each dot hops a little after the one before it. Reduced motion shows still dots.
// ---

import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

export interface LoadingDotsProps {
  /** Dot color. Defaults to the theme's accent. */
  color?: string;
  /** Diameter of each dot. Defaults to 9. */
  size?: number;
  /** Read by screen readers. Defaults to "Loading". */
  accessibilityLabel?: string;
}

/**
 * Three hopping dots.
 *
 * ```tsx
 * <LoadingDots />
 * ```
 */
export function LoadingDots({ color, size = 9, accessibilityLabel = 'Loading' }: LoadingDotsProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  // One cycle of the wave, from 0 to 1, every 1.1 seconds. -1 means still.
  const wave = useSharedValue(-1);

  useEffect(() => {
    if (still) {
      wave.value = -1;
      return;
    }
    wave.value = 0;
    wave.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear }), -1);
    return () => cancelAnimation(wave);
  }, [still, wave]);

  const fill = color ?? theme.accent;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      style={{ width: size * 4.4, height: size * 1.8 }}
    >
      {[0, 1, 2].map((i) => (
        <Dot key={i} index={i} wave={wave} size={size} color={fill} />
      ))}
    </View>
  );
}

function Dot({ index, wave, size, color }: { index: number; wave: SharedValue<number>; size: number; color: string }) {
  const style = useAnimatedStyle(() => {
    const phase = (((wave.value - index * 0.14) % 1) + 1) % 1;
    const hop = wave.value >= 0 && phase < 0.5 ? Math.sin(phase * 2 * Math.PI) : 0;
    return { opacity: 0.5 + 0.5 * hop, transform: [{ translateY: -hop * size * 0.8 }] };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: size * index * 1.7,
          bottom: 0,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}
