// ---nihi
// title: Button Group
// description: Related actions in one capsule, where the pressed segment widens and its neighbors make room.
// category: buttons
// tags: button group, toolbar, segmented, actions, formatting, connected
// use: Two to five actions that belong together, such as undo and redo or text alignment.
// avoid: The buttons switch between views. Use Spring Tabs.
// keys: Tab = Moves between the segments | Enter or Space = Presses the focused one
// a11y: Every action needs a label, which is read even when only its icon is visible.
// motion: The pressed segment takes 30% more room with a spring.
// ---

import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

/** One segment of a ButtonGroup. */
export interface ButtonGroupItem {
  /** Shown when there is no icon, and always read by screen readers. */
  label: string;
  /** Called when pressed. Leave it out to disable the segment. */
  onPress?: () => void;
  /** Shown instead of the label. */
  icon?: NiHiIcon;
  /** Whether a toggle segment is on. Leave it out for a plain action. */
  selected?: boolean;
}

export interface ButtonGroupProps {
  /** The segments, in reading order. */
  items: ButtonGroupItem[];
}

/**
 * Actions joined in one capsule. It fills the width it is given.
 *
 * ```tsx
 * <ButtonGroup
 *   items={[
 *     { label: 'Undo', icon: Undo, onPress: undo },
 *     { label: 'Redo', icon: Redo, onPress: redo },
 *   ]}
 * />
 * ```
 */
export function ButtonGroup({ items }: ButtonGroupProps) {
  const [pressed, setPressed] = useState<number | null>(null);
  return (
    <View style={styles.row}>
      {items.map((item, i) => (
        <Segment
          key={`${i}-${item.label}`}
          item={item}
          first={i === 0}
          last={i === items.length - 1}
          pressed={pressed === i}
          onPressedChange={(down) => setPressed(down ? i : null)}
        />
      ))}
    </View>
  );
}

const OUTER = 24;
const INNER = 8;

function Segment({
  item,
  first,
  last,
  pressed,
  onPressedChange,
}: {
  item: ButtonGroupItem;
  first: boolean;
  last: boolean;
  pressed: boolean;
  onPressedChange: (down: boolean) => void;
}) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const on = item.selected ?? false;
  const color = on ? theme.onAccent : theme.onSurface;
  const flex = useSpring(pressed ? 1.3 : 1, { spring: theme.bouncy });
  const grow = useAnimatedStyle(() => ({ flexGrow: Math.min(2, Math.max(0.5, flex.value)) }));

  // The fill fades over 160 ms, like AnimatedContainer.
  const fill = on ? theme.accent : theme.fill;
  const fade = useSharedValue(1);
  const colors = useRef({ from: fill, to: fill });
  if (colors.current.to !== fill) colors.current = { from: colors.current.to, to: fill };
  const { from, to } = colors.current;
  useEffect(() => {
    fade.value = 0;
    fade.value = still ? 1 : withTiming(1, { duration: 160 });
  }, [fill, still, fade]);
  const background = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(fade.value, [0, 1], [from, to]) }));

  const Icon = item.icon;
  return (
    <Animated.View
      style={[styles.segment, grow]}
      onPointerDown={() => onPressedChange(true)}
      onPointerUp={() => onPressedChange(false)}
      onPointerCancel={() => onPressedChange(false)}
    >
      <Pressable
        onPress={item.onPress}
        accessibilityLabel={item.label}
        accessibilityRole={item.selected == null ? 'button' : 'togglebutton'}
        accessibilityState={item.selected == null ? undefined : { checked: item.selected }}
        scale={1}
        radius={12}
        haptics={item.selected != null}
      >
        <Animated.View
          style={[
            styles.face,
            {
              borderTopStartRadius: first ? OUTER : INNER,
              borderBottomStartRadius: first ? OUTER : INNER,
              borderTopEndRadius: last ? OUTER : INNER,
              borderBottomEndRadius: last ? OUTER : INNER,
            },
            background,
          ]}
        >
          <View style={{ opacity: item.onPress ? 1 : 0.4 }}>
            {Icon ? (
              <Icon color={color} size={22} />
            ) : (
              <Text numberOfLines={1} style={[styles.label, { color }]}>
                {item.label}
              </Text>
            )}
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignSelf: 'stretch', gap: 3 },
  segment: { flexBasis: 0, minWidth: 0 },
  face: { minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
});
