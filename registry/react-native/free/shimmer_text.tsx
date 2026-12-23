// ---nihi
// title: Shimmer Text
// description: Text with a soft light passing through it, for work that is still going on.
// category: effects
// tags: shimmer, loading text, ai, thinking, shine, status
// use: A status line such as "Looking for flights" while something runs.
// avoid: Nothing is happening. It reads as loading.
// a11y: Read as normal text and announced when it changes.
// motion: The light crosses every two seconds. Reduced motion shows plain text.
// ---

import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type TextStyle } from 'react-native';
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

/**
 * Bands of light stacked from wide and faint to narrow and strong. Band m
 * has opacity 1/m, which adds up to a light that fades evenly to its edges.
 */
const BANDS = 8;

export interface ShimmerTextProps {
  /** The status. */
  text: string;
  /** Text style. Its color is replaced. */
  style?: StyleProp<TextStyle>;
}

/**
 * Text with a moving highlight.
 *
 * ```tsx
 * <ShimmerText text="Looking for flights" />
 * ```
 */
export function ShimmerText({ text, style }: ShimmerTextProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const run = useSharedValue(0);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (still) {
      cancelAnimation(run);
      return;
    }
    run.value = 0;
    run.value = withRepeat(withTiming(1, { duration: 2000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(run);
  }, [still, run]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  const textStyle = [styles.text, style];

  return (
    <View onLayout={onLayout}>
      <Text accessibilityLiveRegion="polite" aria-live="polite" style={[textStyle, { color: theme.muted }]}>
        {text}
      </Text>
      {!still &&
        size.width > 0 &&
        Array.from({ length: BANDS }, (_, i) => (
          <Band
            key={i}
            band={BANDS - i}
            run={run}
            width={size.width}
            height={size.height}
            text={text}
            style={[textStyle, { color: theme.onSurface }]}
          />
        ))}
    </View>
  );
}

function Band({
  band,
  run,
  width,
  height,
  text,
  style,
}: {
  band: number;
  run: SharedValue<number>;
  width: number;
  height: number;
  text: string;
  style: StyleProp<TextStyle>;
}) {
  // The light spans 70% of the width, as from Alignment(x - 0.7) to (x + 0.7).
  const half = (width * 0.35 * band) / BANDS;
  const window = useAnimatedStyle(() => {
    const center = ((run.value * 4 - 2 + 1) / 2) * width;
    return { transform: [{ translateX: center - half }] };
  });
  const inner = useAnimatedStyle(() => {
    const center = ((run.value * 4 - 2 + 1) / 2) * width;
    return { transform: [{ translateX: half - center }] };
  });
  return (
    <Animated.View
      style={[styles.band, { width: half * 2, height, opacity: 1 / band }, window]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      <Animated.View style={[{ width, height }, inner]}>
        <Text style={style}>{text}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 17, fontWeight: '500' },
  band: {
    position: 'absolute',
    left: 0,
    top: 0,
    overflow: 'hidden',
    pointerEvents: 'none',
  },
});
