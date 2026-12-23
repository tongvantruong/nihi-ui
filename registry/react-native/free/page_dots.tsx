// ---nihi
// title: Page Dots
// description: Page dots where the current one becomes a pill that follows the finger between pages.
// category: navigation
// tags: page indicator, dots, carousel, pager, onboarding, pagination
// use: Under a pager or carousel with up to about eight pages.
// avoid: The steps have names or must be done in order. Use Step Indicator.
// a11y: Read as "page 2 of 4". Swiping up or down with a screen reader changes the page.
// motion: The pill's width flows from one dot to the next as the page moves.
// ---

import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

/** A #RRGGBB or rgb(a) color with its opacity multiplied by `a`. */
function withAlpha(color: string, a: number): string {
  if (color.startsWith('#') && color.length === 7) {
    const n = parseInt(color.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }
  const parts = color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 1];
  return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${(parts[3] ?? 1) * a})`;
}

export interface PageDotsProps {
  /**
   * The page as a fraction, such as 1.5 halfway between the second and third
   * page. Usually the pager's scroll offset divided by its page width.
   */
  position: SharedValue<number>;
  /** Number of pages. */
  count: number;
  /** Called with the page a screen reader asks for. Leave it out to make the dots read-only. */
  onPageChange?: (page: number) => void;
  /** Color of the pill. Defaults to the theme's accent. */
  color?: string;
}

/**
 * Dots that follow a pager's scroll position.
 *
 * ```tsx
 * const page = useSharedValue(0);
 * const onScroll = useAnimatedScrollHandler((e) => {
 *   page.value = e.contentOffset.x / width;
 * });
 * <PageDots position={page} count={4} onPageChange={(i) => pager.current?.scrollTo({ x: i * width })} />
 * ```
 */
export function PageDots({ position, count, onPageChange, color }: PageDotsProps) {
  const theme = useNiHiTheme();
  const [page, setPage] = useState(() => Math.round(Math.min(Math.max(position.value, 0), count - 1)));

  useAnimatedReaction(
    () => Math.round(Math.min(Math.max(position.value, 0), count - 1)),
    (now, before) => {
      if (now !== before) runOnJS(setPage)(now);
    },
  );

  const text = (i: number) => `Page ${i + 1} of ${count}`;
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityValue={{ text: text(page) }}
      accessibilityActions={onPageChange ? [{ name: 'increment' }, { name: 'decrement' }] : undefined}
      onAccessibilityAction={(event) => {
        const next = event.nativeEvent.actionName === 'increment' ? page + 1 : page - 1;
        if (next >= 0 && next < count) onPageChange?.(next);
      }}
      style={styles.row}
    >
      {Array.from({ length: count }, (_, i) => (
        <Dot
          key={i}
          index={i}
          position={position}
          count={count}
          idle={withAlpha(theme.onSurface, 0.24)}
          active={color ?? theme.accent}
        />
      ))}
    </View>
  );
}

function Dot({
  index,
  position,
  count,
  idle,
  active,
}: {
  index: number;
  position: SharedValue<number>;
  count: number;
  idle: string;
  active: string;
}) {
  const style = useAnimatedStyle(() => {
    const at = Math.min(Math.max(position.value, 0), count - 1);
    const near = Math.min(Math.max(1 - Math.abs(at - index), 0), 1);
    return { width: 8 + 18 * near, backgroundColor: interpolateColor(near, [0, 1], [idle, active]) };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignSelf: 'center' },
  dot: { height: 8, margin: 3.5, borderRadius: 4 },
});
