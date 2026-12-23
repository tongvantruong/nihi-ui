// ---nihi
// title: Spring Nav Bar
// description: A bottom navigation bar whose highlight stretches to the new tab and unfolds its label.
// category: navigation
// tags: bottom navigation, tab bar, nav bar, tabs, app shell, badge
// use: Two to five top-level screens of an app.
// avoid: The tabs filter one screen. Use Spring Tabs or Scroll Tab Bar.
// keys: Tab = Moves between destinations | Enter or Space = Opens the focused one
// a11y: Every destination is announced as a tab with its selected state and badge.
// motion: The picked item widens around its label while the others give up room.
// ---

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle } from 'react-native-reanimated';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

/** One destination of a SpringNavBar. */
export interface NavBarItem {
  /** Icon while another destination is open. */
  icon: NiHiIcon;
  /** Icon while this one is open. Defaults to icon. */
  selectedIcon?: NiHiIcon;
  /** One short word. */
  label: string;
  /** Number of new things. Zero hides the badge. */
  badge?: number;
}

export interface SpringNavBarProps {
  /** The destinations. */
  items: NavBarItem[];
  /** The open destination. */
  index: number;
  /** Called with the index of the requested destination. */
  onValueChange: (index: number) => void;
}

/**
 * A bar for the bottom of the main screens. Add the bottom safe-area inset
 * below it yourself, as its background should reach the screen's edge.
 *
 * ```tsx
 * <SpringNavBar
 *   index={tab}
 *   onValueChange={setTab}
 *   items={[
 *     { icon: Home, label: 'Home' },
 *     { icon: Search, label: 'Search' },
 *   ]}
 * />
 * ```
 */
export function SpringNavBar({ items, index, onValueChange }: SpringNavBarProps) {
  const theme = useNiHiTheme();
  return (
    <View style={[styles.bar, { backgroundColor: theme.surface, borderTopColor: theme.line }]}>
      {items.map((item, i) => (
        <Destination key={i} item={item} selected={i === index} onPress={() => onValueChange(i)} />
      ))}
    </View>
  );
}

function Destination({ item, selected, onPress }: { item: NavBarItem; selected: boolean; onPress: () => void }) {
  const theme = useNiHiTheme();
  const t = useSpring(selected ? 1 : 0, { spring: theme.bouncy });
  const [labelWidth, setLabelWidth] = useState(0);
  const badge = item.badge ?? 0;
  const Icon = selected ? (item.selectedIcon ?? item.icon) : item.icon;

  const grow = useAnimatedStyle(() => ({ flexGrow: 1000 + 900 * Math.min(Math.max(t.value, 0), 1.2) }));
  const pill = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(Math.min(Math.max(t.value, 0), 1), [0, 1], ['transparent', theme.accent]),
  }));
  const label = useAnimatedStyle(() => {
    const on = Math.min(Math.max(t.value, 0), 1);
    return { width: labelWidth * on, opacity: on };
  });
  const muted = useAnimatedStyle(() => ({ opacity: 1 - Math.min(Math.max(t.value, 0), 1) }));
  const lit = useAnimatedStyle(() => ({ opacity: Math.min(Math.max(t.value, 0), 1) }));

  // The colors blend from muted to onAccent: two copies, cross-faded.
  const content = (color: string) => (
    <View style={styles.content}>
      <View>
        <Icon color={color} size={24} />
        {badge > 0 && <View style={[styles.badge, { backgroundColor: theme.danger, borderColor: theme.surface }]} />}
      </View>
      <Animated.View style={[styles.clip, label]}>
        <View style={styles.wide}>
          <Text numberOfLines={1} style={[styles.text, { color }]}>
            {item.label}
          </Text>
        </View>
      </Animated.View>
    </View>
  );

  return (
    <Animated.View style={[styles.slot, grow]}>
      <Pressable
        onPress={onPress}
        accessibilityLabel={item.label}
        accessibilityValue={badge > 0 ? `${badge} new` : undefined}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        radius={24}
        scale={0.94}
        haptics={!selected}
      >
        <Animated.View style={[styles.pill, pill]}>
          <Animated.View style={muted}>{content(theme.muted)}</Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, styles.center, lit]}>{content(theme.onAccent)}</Animated.View>
        </Animated.View>
      </Pressable>
      {/* Measures the label's natural width, which the open item unfolds to. */}
      <View
        style={styles.measure}
        pointerEvents="none"
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <Text
          numberOfLines={1}
          style={styles.text}
          onLayout={(event) => setLabelWidth(Math.ceil(event.nativeEvent.layout.width))}
        >
          {item.label}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignSelf: 'stretch',
  },
  slot: { flexBasis: 0, minWidth: 0 },
  pill: {
    height: 48,
    paddingHorizontal: 8,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center' },
  badge: { position: 'absolute', end: -2, top: -2, width: 10, height: 10, borderRadius: 5, borderWidth: 1.5 },
  clip: { overflow: 'hidden', height: 20 },
  wide: { position: 'absolute', top: 0, start: 0, width: 1000, flexDirection: 'row' },
  text: { fontSize: 15, lineHeight: 20, fontWeight: '500', paddingStart: 8 },
  measure: { position: 'absolute', width: 1000, opacity: 0, flexDirection: 'row', alignItems: 'flex-start' },
});
