// ---nihi
// title: Spring Tabs
// description: A segmented tab bar whose indicator stretches toward the new tab, then snaps its tail in behind it.
// category: navigation
// tags: tabs, segmented control, indicator, navigation, filter, spring
// use: Switching between two to five views of the same content.
// avoid: Moving between main areas of the app. Use Spring Nav Bar.
// keys: Arrow Left or Right = Moves between tabs
// a11y: Announced as one group of tabs with the selected one marked.
// motion: The front of the indicator leaves first and its tail follows.
// ---

import { useEffect, useRef, useState } from 'react';
import { I18nManager, Platform, Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

const INSET = 4;
const HEIGHT = 48;

/** A #RRGGBB or rgb(a) color with its opacity multiplied by `a`. */
function withAlpha(color: string, a: number): string {
  if (color.startsWith('#') && color.length === 7) {
    const n = parseInt(color.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }
  const parts = color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 1];
  return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${(parts[3] ?? 1) * a})`;
}

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no ring. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

export interface SpringTabsProps {
  /** Tab labels. Keep them short: long ones are cut off. */
  tabs: string[];
  /** The selected tab. */
  index: number;
  /** Called with the requested tab. */
  onValueChange: (index: number) => void;
  /** What the tabs switch between, read by screen readers. */
  accessibilityLabel?: string;
}

/**
 * A row of equal-width tabs with a stretching indicator. It fills the
 * available width.
 *
 * It is controlled: update `index` when `onValueChange` is called. When
 * focused with a keyboard, the arrow keys, Home and End change the tab.
 *
 * ```tsx
 * <SpringTabs
 *   tabs={['Day', 'Week', 'Month']}
 *   index={range}
 *   accessibilityLabel="Range"
 *   onValueChange={setRange}
 * />
 * ```
 */
export function SpringTabs({ tabs, index, onValueChange, accessibilityLabel }: SpringTabsProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const rtl = I18nManager.isRTL;
  // The indicator's two edges, measured in tabs. They move on different
  // springs, which is what stretches it.
  const start = useSharedValue(index);
  const end = useSharedValue(index + 1);
  const width = useSharedValue(0);
  const before = useRef(index);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const old = before.current;
    before.current = index;
    if (old === index) return;
    if (still) {
      start.value = index;
      end.value = index + 1;
      return;
    }
    const forward = index > old;
    start.value = withSpring(index, forward ? theme.smooth : theme.snappy);
    end.value = withSpring(index + 1, forward ? theme.snappy : theme.smooth);
  }, [index, still, start, end, theme]);

  const select = (i: number) => {
    if (i === index || i < 0 || i >= tabs.length) return;
    if (theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    onValueChange(i);
  };

  const count = tabs.length;
  const indicator = useAnimatedStyle(() => {
    // Overshoot past the outer tabs is squashed against the wall.
    const w = width.value;
    const tab = w / count;
    const shortest = Math.min(tab, HEIGHT);
    const left = Math.min(Math.max(start.value * tab, 0), Math.max(0, w - shortest));
    const right = Math.min(Math.max(end.value * tab, left + shortest), w);
    return { [rtl ? 'right' : 'left']: left + INSET, width: Math.max(0, right - left - INSET * 2) };
  });

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      focusable
      onFocus={(event) => setFocused(keyboardFocus(event))}
      onBlur={() => setFocused(false)}
      onKeyDown={(event) => {
        const key = event.nativeEvent.key;
        const target =
          key === 'ArrowRight'
            ? index + (rtl ? -1 : 1)
            : key === 'ArrowLeft'
              ? index + (rtl ? 1 : -1)
              : key === 'Home'
                ? 0
                : key === 'End'
                  ? count - 1
                  : null;
        if (target != null) select(target);
      }}
      onLayout={(event) => {
        width.value = event.nativeEvent.layout.width;
      }}
      style={[
        styles.bar,
        { backgroundColor: withAlpha(theme.track, 0.18) },
        focused && { outlineWidth: 2, outlineColor: theme.onSurface, outlineOffset: 3, outlineStyle: 'solid' },
      ]}
    >
      <Animated.View pointerEvents="none" style={[styles.indicator, { backgroundColor: theme.accent }, indicator]} />
      {tabs.map((tab, i) => (
        <Pressable
          key={i}
          onPress={() => select(i)}
          accessibilityRole="tab"
          accessibilityLabel={tab}
          accessibilityState={{ selected: i === index }}
          focusable={false}
          style={styles.tab}
        >
          <Label text={tab} index={i} start={start} end={end} />
        </Pressable>
      ))}
    </View>
  );
}

function Label({
  text,
  index: i,
  start,
  end,
}: {
  text: string;
  index: number;
  start: SharedValue<number>;
  end: SharedValue<number>;
}) {
  const theme = useNiHiTheme();
  const color = useAnimatedStyle(() => {
    // How much of this tab the indicator covers, from 0 to 1.
    const left = Math.min(Math.max(start.value, i), i + 1);
    const right = Math.min(Math.max(end.value, i), i + 1);
    const covered = Math.min(Math.max(right - left, 0), 1);
    return { color: interpolateColor(covered, [0, 1], [theme.muted, theme.onAccent]) };
  });
  return (
    <Animated.Text numberOfLines={1} style={[styles.label, color]}>
      {text}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignSelf: 'stretch', minHeight: HEIGHT, borderRadius: HEIGHT / 2 },
  indicator: { position: 'absolute', top: INSET, bottom: INSET, borderRadius: HEIGHT / 2 - INSET },
  tab: { flex: 1, minHeight: HEIGHT, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
});
