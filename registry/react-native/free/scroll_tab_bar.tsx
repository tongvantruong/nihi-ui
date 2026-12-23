// ---nihi
// title: Scroll Tab Bar
// description: Scrollable tabs whose underline stretches like elastic between labels and keeps the open tab in view.
// category: navigation
// tags: tabs, tab bar, scrollable, underline, categories, sections
// use: More tabs than fit on the screen, such as categories.
// avoid: There are two to four short tabs. Use Spring Tabs.
// keys: Tab = Moves between tabs | Enter or Space = Opens the focused tab
// motion: The leading edge of the underline arrives before the trailing edge.
// ---

import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

const PADDING = 14;

export interface ScrollTabBarProps {
  /** The labels. */
  tabs: string[];
  /** The open tab. */
  index: number;
  /** Called with the index of the requested tab. */
  onValueChange: (index: number) => void;
}

/**
 * A row of tabs that scrolls sideways.
 *
 * ```tsx
 * <ScrollTabBar
 *   tabs={['For you', 'Science', 'Culture', 'Travel']}
 *   index={tab}
 *   onValueChange={setTab}
 * />
 * ```
 */
export function ScrollTabBar({ tabs, index, onValueChange }: ScrollTabBarProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const scroller = useRef<ScrollViewInstance>(null);
  const viewport = useRef(0);
  // Left and width of every tab, in the row's coordinates.
  const boxes = useSharedValue<number[]>(tabs.map(() => 0));
  const lefts = useRef<number[]>([]);
  const widths = useRef<number[]>([]);
  const lead = useSpring(index, { spring: theme.snappy });
  const trail = useSpring(index);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const left = lefts.current[index];
    const width = widths.current[index];
    if (left == null || width == null) return;
    // Centers the open tab, as Scrollable.ensureVisible with alignment 0.5 does.
    scroller.current?.scrollTo({ x: Math.max(0, 8 + left + width / 2 - viewport.current / 2), animated: !still });
  }, [index, still]);

  const measure = (i: number, left: number, width: number) => {
    lefts.current[i] = left;
    widths.current[i] = width;
    const next = tabs.map((_, j) => [lefts.current[j] ?? 0, widths.current[j] ?? 0]).flat();
    boxes.value = next;
  };

  const line = useAnimatedStyle(() => {
    const b = boxes.value;
    const count = b.length / 2;
    if (count === 0) return { left: 0, width: 0 };
    const edges = (at: number) => {
      const t = Math.min(Math.max(at, 0), count - 1);
      const lo = Math.floor(t);
      const hi = Math.ceil(t);
      const f = t - lo;
      const l = b[lo * 2]! + PADDING + (b[hi * 2]! - b[lo * 2]!) * f;
      const rLo = b[lo * 2]! + b[lo * 2 + 1]! - PADDING;
      const rHi = b[hi * 2]! + b[hi * 2 + 1]! - PADDING;
      return [l, rLo + (rHi - rLo) * f];
    };
    const a = edges(lead.value);
    const c = edges(trail.value);
    const left = Math.min(a[0]!, c[0]!);
    return { left, width: Math.max(0, Math.max(a[1]!, c[1]!) - left) };
  });

  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      onLayout={(event) => {
        viewport.current = event.nativeEvent.layout.width;
      }}
      style={styles.scroller}
    >
      <View style={styles.row} accessibilityRole="tablist">
        {tabs.map((tab, i) => (
          <View key={i} onLayout={(event) => measure(i, event.nativeEvent.layout.x, event.nativeEvent.layout.width)}>
            <Tab label={tab} selected={i === index} onPress={() => onValueChange(i)} />
          </View>
        ))}
        <Animated.View pointerEvents="none" style={[styles.line, { backgroundColor: theme.accent }, line]} />
      </View>
    </ScrollView>
  );
}

function Tab({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const on = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    on.value = still ? (selected ? 1 : 0) : withTiming(selected ? 1 : 0, { duration: 160 });
  }, [selected, still, on]);
  const color = useAnimatedStyle(() => ({
    color: interpolateColor(on.value, [0, 1], [theme.muted, theme.onSurface]),
  }));
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      radius={10}
      style={styles.tab}
    >
      <Animated.Text style={[styles.label, color]}>{label}</Animated.Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroller: { flexGrow: 0, alignSelf: 'stretch' },
  content: { paddingHorizontal: 8 },
  row: { flexDirection: 'row' },
  tab: { minHeight: 48, paddingHorizontal: PADDING, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  line: { position: 'absolute', bottom: 1, height: 3, borderRadius: 2 },
});
