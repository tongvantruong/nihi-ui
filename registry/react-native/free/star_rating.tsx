// ---nihi
// title: Star Rating
// description: Stars that fill one after another as a finger slides over them, with half stars for showing averages.
// category: selection
// tags: rating, stars, review, score, feedback, half star
// use: Asking for a score after an order or trip, or showing an average.
// avoid: You want to know how people feel rather than a score. Use Mood Picker.
// keys: Arrow Right or Up = One star more | Arrow Left or Down = One star less
// a11y: Works as one adjustable control, so a screen reader does not read five separate stars.
// motion: Each star pops as it fills, a little after the one before it.
// ---

import { useRef, useState } from 'react';
import { I18nManager, Platform, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

const STAR =
  'm12 17.27 4.15 2.51c.76.46 1.69-.22 1.49-1.08l-1.1-4.72 3.67-3.18c.67-.58.31-1.68-.57-1.75l-4.83-.41-1.89-4.46c-.34-.81-1.5-.81-1.84 0L9.19 8.63l-4.83.41c-.88.07-1.24 1.17-.57 1.75l3.67 3.18-1.1 4.72c-.2.86.73 1.54 1.49 1.08l4.15-2.5z';

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no ring. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

export interface StarRatingProps {
  /** Filled stars. Fractions are drawn when it is read-only. */
  value: number;
  /** Called with a whole number of stars. Leave it out to make it read-only. */
  onValueChange?: (value: number) => void;
  /** Number of stars. Defaults to 5. */
  count?: number;
  /**
   * Size of each star. Keep it at 40 or more when people can change it.
   * Stars shrink when there isn't room for `count` of them. Defaults to 40.
   */
  size?: number;
  /** Color of filled stars. Defaults to the theme's accent. */
  color?: string;
  /** What is rated, read by screen readers. Defaults to "Rating". */
  accessibilityLabel?: string;
}

/**
 * A row of stars to pick or show a rating.
 *
 * ```tsx
 * <StarRating value={stars} onValueChange={setStars} />
 * ```
 */
export function StarRating({
  value,
  onValueChange,
  count = 5,
  size = 40,
  color,
  accessibilityLabel = 'Rating',
}: StarRatingProps) {
  const theme = useNiHiTheme();
  const rtl = I18nManager.isRTL;
  const [focused, setFocused] = useState(false);
  // The star size of the last layout: size, or less to fit.
  const [star, setStar] = useState(size);
  const latest = useRef({ value, onValueChange, count, star });
  latest.current = { value, onValueChange, count, star };

  const set = (next: number) => {
    const now = latest.current;
    const clamped = Math.min(now.count, Math.max(1, next));
    if (clamped === now.value || !now.onValueChange) return;
    if (theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    now.value = clamped;
    now.onValueChange(clamped);
  };
  const at = (x: number) => {
    const { star: s, count: n } = latest.current;
    set(Math.ceil((rtl ? s * n - x : x) / s));
  };

  const text = (v: number) => `${v === Math.round(v) ? Math.round(v) : v.toFixed(1)} of ${count}`;

  const pan = usePanGesture({
    enabled: onValueChange != null,
    runOnJS: true,
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onBegin: (e) => at(e.x),
    onUpdate: (e) => at(e.x),
  });

  const stars = (
    <View style={styles.row} onLayout={(e) => setStar(Math.min(size, e.nativeEvent.layout.width / count))}>
      {Array.from({ length: count }, (_, i) => (
        <Star
          key={i}
          fill={Math.min(1, Math.max(0, value - i))}
          size={size}
          star={star}
          color={color ?? theme.accent}
          rest={theme.onSurface}
          rtl={rtl}
        />
      ))}
    </View>
  );

  if (onValueChange == null) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${accessibilityLabel}, ${text(value)}`}
        style={styles.fit}
      >
        {stars}
      </View>
    );
  }

  const more = Math.min(count, Math.max(1, value + 1));
  const less = Math.min(count, Math.max(1, value - 1));
  return (
    <GestureDetector gesture={pan}>
      <View
        accessible
        focusable
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: text(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => set(e.nativeEvent.actionName === 'increment' ? more : less)}
        onKeyDown={(e) => {
          const key = e.nativeEvent.key;
          const by =
            key === 'ArrowRight' || key === 'ArrowUp' ? 1 : key === 'ArrowLeft' || key === 'ArrowDown' ? -1 : 0;
          if (by === 0) return;
          e.preventDefault?.();
          set(latest.current.value + by);
        }}
        onFocus={(e) => setFocused(keyboardFocus(e))}
        onBlur={() => setFocused(false)}
        style={[
          styles.fit,
          styles.target,
          { borderRadius: theme.radiusSmall },
          focused && { outlineWidth: 2, outlineColor: theme.onSurface, outlineStyle: 'solid' },
        ]}
      >
        {stars}
      </View>
    </GestureDetector>
  );
}

function Star({
  fill,
  size,
  star,
  color,
  rest,
  rtl,
}: {
  fill: number;
  size: number;
  star: number;
  color: string;
  rest: string;
  rtl: boolean;
}) {
  const theme = useNiHiTheme();
  const t = useSpring(fill, { spring: theme.bouncy });
  // Largest halfway, so a star pops while it fills.
  const pop = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + 0.6 * Math.min(0.25, Math.max(0, t.value * (1 - t.value))) }],
  }));
  const part = useAnimatedStyle(() => ({ width: `${Math.min(1, Math.max(0, t.value)) * 100}%` }));
  return (
    <Animated.View style={[styles.star, { width: size }, pop]}>
      <Svg width="100%" height="100%" viewBox="0 0 24 24">
        <Path fill={rest} fillOpacity={0.18} d={STAR} />
      </Svg>
      <Animated.View style={[styles.part, rtl ? { right: 0 } : { left: 0 }, part]}>
        <View style={[styles.full, rtl ? { right: 0 } : { left: 0 }, { width: star, height: star }]}>
          <Svg width={star} height={star} viewBox="0 0 24 24">
            <Path fill={color} d={STAR} />
          </Svg>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fit: { maxWidth: '100%' },
  target: { minHeight: 48, justifyContent: 'center' },
  row: { flexDirection: 'row' },
  star: { flexShrink: 1, minWidth: 0, aspectRatio: 1 },
  part: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
  full: { position: 'absolute', top: 0 },
});
