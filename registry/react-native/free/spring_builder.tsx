// ---nihi
// title: Spring Builder
// description: A value that springs to every new target, keeping its speed when the target changes halfway.
// category: foundation
// tags: animation, spring, implicit, tween, physics, hook, reanimated
// use: Any property that should follow state with a spring instead of a fixed duration.
// avoid: A finger drives the value directly. Set a shared value in the gesture and spring it on release, so the release velocity carries over.
// motion: Runs Reanimated's spring physics with the theme's springs. With reduced motion the value jumps straight to its target.
// ---

import { useEffect, useRef } from 'react';
import { useReducedMotion, useSharedValue, withDelay, withSpring, type SharedValue } from 'react-native-reanimated';

import { useNiHiTheme, type Spring } from '../theme/nihi_theme';

export interface SpringOptions {
  /** Where the first render starts. Leave it out to start at the target, without moving. */
  from?: number;
  /** How long the entrance from `from` waits, in milliseconds. Later changes never wait. */
  delay?: number;
  /** The spring. Defaults to the theme's smooth spring. */
  spring?: Spring;
}

/**
 * Animates to `value` with a spring whenever it changes, and returns a
 * Reanimated shared value to read in `useAnimatedStyle` or `useAnimatedProps`.
 *
 * The value can overshoot, so clamp it before using it as an opacity or a
 * size.
 *
 * ```tsx
 * const t = useSpring(open ? 1 : 0);
 * const style = useAnimatedStyle(() => ({
 *   transform: [{ rotate: `${t.value * 180}deg` }],
 * }));
 * return <Animated.View style={style}><Chevron /></Animated.View>;
 * ```
 */
export function useSpring(value: number, { from, delay = 0, spring }: SpringOptions = {}): SharedValue<number> {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const current = useSharedValue(from ?? value);
  const first = useRef(true);
  const physics = spring ?? theme.smooth;

  useEffect(() => {
    const entrance = first.current;
    first.current = false;
    if (still) {
      current.value = value;
      return;
    }
    const move = withSpring(value, physics);
    current.value = entrance && delay > 0 ? withDelay(delay, move) : move;
    // The spring is read when the target changes; a new spring alone doesn't restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, still]);

  return current;
}
