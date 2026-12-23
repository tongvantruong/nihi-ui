// ---nihi
// title: Wheel Picker
// description: One or more rolling columns that click from item to item, for times, dates and units.
// category: inputs
// tags: wheel, picker, time, date, cupertino, scroll, alarm, duration
// use: Times, durations and other short lists that people know in order.
// avoid: The options have no natural order. Use Morph Select.
// keys: Tab = Moves between columns | Arrow Up or Down = Moves one item
// a11y: Each column is one adjustable control with its own name.
// motion: Rolls with momentum and locks onto the nearest item.
// ---

import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View, type AccessibilityActionEvent, type KeyDownEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

const EXTENT = 44;
const DIAMETER_RATIO = 1.5;
const SQUEEZE = 1.05;
const DIMMED = 0.45;
/** Items drawn on each side of the middle one. */
const REACH = 6;

/** One column of a WheelPicker. */
export interface WheelColumn {
  /** What the column picks, read by screen readers. */
  label: string;
  /** The texts, in order. */
  items: string[];
  /** The picked item. */
  index: number;
  /** Called with the index of the item that rolls into the middle. */
  onValueChange: (index: number) => void;
}

export interface WheelPickerProps {
  /** The columns, in reading order. */
  columns: WheelColumn[];
  /** Total height. Defaults to 210. */
  height?: number;
}

/**
 * Rolling columns of text.
 *
 * ```tsx
 * <WheelPicker
 *   columns={[
 *     {
 *       label: 'Hour',
 *       items: Array.from({ length: 24 }, (_, h) => String(h)),
 *       index: hour,
 *       onValueChange: setHour,
 *     },
 *   ]}
 * />
 * ```
 */
export function WheelPicker({ columns, height = 210 }: WheelPickerProps) {
  const theme = useNiHiTheme();
  return (
    <View style={[styles.picker, { height }]}>
      <View style={[styles.band, { backgroundColor: theme.fill, top: (height - 48) / 2 }]} />
      {columns.map((column) => (
        <Wheel key={column.label} column={column} height={height} />
      ))}
    </View>
  );
}

function Wheel({ column, height }: { column: WheelColumn; height: number }) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const { items, index, label } = column;
  const last = items.length - 1;
  const [focused, setFocused] = useState(false);
  // Position in items: 2.5 is halfway between the third and fourth.
  const offset = useSharedValue(index);
  const busy = useSharedValue(false);
  const moved = useSharedValue(false);
  const [center, setCenter] = useState(index);
  const latest = useRef(column);
  latest.current = column;

  const report = (i: number) => {
    setCenter(i);
    if (theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    if (i !== latest.current.index) latest.current.onValueChange(i);
  };
  useAnimatedReaction(
    () => Math.min(last, Math.max(0, Math.round(offset.value))),
    (i, previous) => {
      if (previous != null && i !== previous) runOnJS(report)(i);
    },
  );

  const roll = (to: number) => {
    if (to < 0 || to > last) return;
    offset.value = still
      ? to
      : withTiming(to, { duration: 260, easing: Easing.out(Easing.back(1.70158)) }, () => {
          busy.value = false;
        });
  };

  // Follows changes from outside, but never fights a finger.
  useEffect(() => {
    if (!busy.value && Math.round(offset.value) !== index) roll(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const pan = usePanGesture({
    activeOffsetY: [-4, 4],
    onBegin: () => {
      'worklet';
      busy.value = true;
      cancelAnimation(offset);
    },
    onUpdate: (event) => {
      'worklet';
      const out = offset.value < 0 || offset.value > last;
      offset.value -= (event.changeY / EXTENT) * (out ? 0.4 : 1);
    },
    onDeactivate: (event) => {
      'worklet';
      const v = -event.velocityY / EXTENT;
      const target = Math.min(last, Math.max(0, Math.round(offset.value + v * 0.3)));
      moved.value = true;
      offset.value = withSpring(target, { mass: 1, stiffness: 200, damping: 26, velocity: v }, () => {
        busy.value = false;
      });
    },
    onFinalize: () => {
      'worklet';
      // A touch that never became a drag settles where it stopped the wheel.
      if (moved.value) {
        moved.value = false;
        return;
      }
      offset.value = withSpring(
        Math.min(last, Math.max(0, Math.round(offset.value))),
        { mass: 1, stiffness: 200, damping: 26 },
        () => {
          busy.value = false;
        },
      );
    },
  });

  const onKeyDown = (event: KeyDownEvent) => {
    const key = event.nativeEvent.key;
    const by = key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0;
    if (by === 0) return;
    event.preventDefault();
    roll(index + by);
  };

  const shown: number[] = [];
  for (let i = Math.max(0, center - REACH); i <= Math.min(last, center + REACH); i++) shown.push(i);
  const band = (height - EXTENT) / 2;

  return (
    <GestureDetector gesture={pan}>
      <View
        focusable
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: items[index] }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event: AccessibilityActionEvent) =>
          roll(index + (event.nativeEvent.actionName === 'increment' ? 1 : -1))
        }
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={onKeyDown}
        style={[
          styles.wheel,
          { outlineWidth: focused ? 2 : 0, outlineColor: theme.onSurface, outlineStyle: 'solid', outlineOffset: -2 },
        ]}
      >
        <View style={[StyleSheet.absoluteFill, { opacity: DIMMED }]}>
          {shown.map((i) => (
            <Item key={i} i={i} text={items[i]!} offset={offset} height={height} shift={0} />
          ))}
        </View>
        {/* The middle row, drawn again at full strength. */}
        <View style={[styles.middle, { top: band, height: EXTENT, backgroundColor: theme.surface }]}>
          <View style={[styles.fill, { backgroundColor: theme.fill }]} />
          {shown.map((i) => (
            <Item key={i} i={i} text={items[i]!} offset={offset} height={height} shift={-band} />
          ))}
        </View>
      </View>
    </GestureDetector>
  );
}

/** One item, placed on the drum and turned away as it leaves the middle. */
function Item({
  i,
  text,
  offset,
  height,
  shift,
}: {
  i: number;
  text: string;
  offset: SharedValue<number>;
  height: number;
  shift: number;
}) {
  const theme = useNiHiTheme();
  const radius = (height * DIAMETER_RATIO) / 2;
  const place = useAnimatedStyle(() => {
    const angle = ((i - offset.value) * EXTENT * SQUEEZE) / radius;
    const visible = Math.abs(angle) < Math.PI / 2;
    return {
      opacity: visible ? 1 : 0,
      transform: [
        {
          // Placed on a drum, like Flutter's ListWheelScrollView.
          translateY: shift + height / 2 - EXTENT / 2 + radius * Math.sin(Math.max(-1.57, Math.min(1.57, angle))),
        },
        // The drum turns each item away, flattening it toward the edges.
        { scaleY: Math.max(0, Math.cos(angle)) },
      ],
    };
  });
  return (
    <Animated.View style={[styles.item, place]}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.text, { color: theme.onSurface }]}>
        {text}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  picker: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'center' },
  band: { position: 'absolute', left: 0, right: 0, height: 48, borderRadius: 14 },
  wheel: { flex: 1, borderRadius: 14, overflow: 'hidden' },
  middle: { position: 'absolute', left: 0, right: 0, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, right: 0, top: -2, bottom: -2 },
  item: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: EXTENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontSize: 22, lineHeight: 28, fontVariant: ['tabular-nums'] },
});
