// ---nihi
// title: Tactile Switch
// description: An on/off switch whose thumb stretches under the finger, carries fling velocity and squashes against the end of its track.
// category: selection
// tags: switch, toggle, spring, form, settings
// use: A setting that takes effect at once.
// avoid: The change needs a Save button. Use Spring Checkbox.
// keys: Enter or Space = Switches
// a11y: Announced as a switch that is on or off.
// motion: The thumb stretches under the finger and keeps the speed of a flick.
// ---

import { useEffect, useRef, useState } from 'react';
import { I18nManager, Platform, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolateColor,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

const WIDTH = 56;
const HEIGHT = 34;
const PADDING = 3;
const DIAMETER = HEIGHT - PADDING * 2;
const TRAVEL = WIDTH - HEIGHT;

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no ring. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

export interface TactileSwitchProps {
  /** Whether the switch is on. */
  value: boolean;
  /** Called with the new value. Leave it out to disable the switch. */
  onValueChange?: (value: boolean) => void;
  /** Read by screen readers, such as "Notifications". */
  accessibilityLabel?: string;
  /** Track color when on. Defaults to the theme's accent. */
  activeColor?: string;
  /** Track color when off. Defaults to the theme's track. */
  inactiveColor?: string;
}

/**
 * A spring-driven on/off switch. It is controlled, like React Native's own
 * Switch: update `value` when `onValueChange` is called. If you don't, the
 * thumb springs back.
 *
 * It can be tapped, dragged or flicked, or toggled with Space and Enter.
 * Motion is skipped when the system asks for reduced motion.
 *
 * ```tsx
 * <TactileSwitch
 *   value={notificationsOn}
 *   accessibilityLabel="Notifications"
 *   onValueChange={setNotificationsOn}
 * />
 * ```
 */
export function TactileSwitch({
  value,
  onValueChange,
  accessibilityLabel,
  activeColor,
  inactiveColor,
}: TactileSwitchProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const enabled = onValueChange != null;
  const rtl = I18nManager.isRTL;
  // 0 is off and 1 is on. Springs may pass the ends; the overshoot squashes the thumb.
  const position = useSharedValue(value ? 1 : 0);
  const press = useSharedValue(0);
  const start = useSharedValue(0);
  const [focused, setFocused] = useState(false);
  const latest = useRef(value);
  latest.current = value;

  const settle = (to: boolean, velocity = 0) => {
    position.value = still ? (to ? 1 : 0) : withSpring(to ? 1 : 0, { ...theme.bouncy, velocity });
  };
  const setPressed = (down: boolean) => {
    press.value = still ? 0 : withSpring(down ? 1 : 0, theme.snappy);
  };

  // A new value from the parent, or a rejected one, moves the thumb home.
  useEffect(() => {
    settle(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const request = (next: boolean, velocity: number) => {
    const before = latest.current;
    settle(next, velocity);
    if (next !== before) onValueChange?.(next);
    // After the parent has had a frame to accept it: a rejected change springs back.
    requestAnimationFrame(() => {
      if (latest.current !== next) settle(latest.current);
    });
  };

  const pan = usePanGesture({
    enabled,
    activeOffsetX: [-6, 6],
    onActivate: () => {
      'worklet';
      start.value = Math.min(1, Math.max(0, position.value));
      press.value = withSpring(1, theme.snappy);
    },
    onUpdate: (event) => {
      'worklet';
      const dx = rtl ? -event.translationX : event.translationX;
      position.value = Math.min(1, Math.max(0, start.value + dx / TRAVEL));
    },
    onDeactivate: (event) => {
      'worklet';
      press.value = withSpring(0, theme.snappy);
      const velocity = Math.min(20, Math.max(-20, (rtl ? -event.velocityX : event.velocityX) / TRAVEL));
      // A flick decides by direction, a slow release by the nearest end.
      const next = Math.abs(velocity) > 4 ? velocity > 0 : position.value >= 0.5;
      runOnJS(request)(next, velocity);
    },
  });

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      Math.min(1, Math.max(0, position.value)),
      [0, 1],
      [inactiveColor ?? theme.track, activeColor ?? theme.accent],
    ),
  }));
  const thumb = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, position.value));
    // Pressing widens the thumb; overshooting an end squashes it on the wall.
    const overshoot = Math.abs(position.value - t) * TRAVEL;
    const width = Math.min(DIAMETER * 1.4, Math.max(DIAMETER * 0.7, DIAMETER + 5 * press.value - overshoot));
    const left = PADDING + (WIDTH - PADDING * 2 - width) * t;
    return {
      width,
      [rtl ? 'right' : 'left']: left,
      backgroundColor: interpolateColor(t, [0, 1], [theme.thumb, theme.onAccent]),
    };
  });

  return (
    <Pressable
      disabled={!enabled}
      onPress={() => request(!latest.current, 0)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onFocus={(event) => setFocused(keyboardFocus(event))}
      onBlur={() => setFocused(false)}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled: !enabled }}
      // 60x48 keeps the touch target comfortable around a smaller track.
      style={styles.target}
    >
      <GestureDetector gesture={pan}>
        <View style={[styles.center, { opacity: enabled ? 1 : 0.4 }]}>
          <Animated.View
            style={[
              styles.track,
              track,
              focused && { outlineWidth: 2, outlineColor: theme.onSurface, outlineOffset: 3, outlineStyle: 'solid' },
            ]}
          >
            <Animated.View style={[styles.thumb, { boxShadow: `0px 1px 2px ${theme.shadow}` }, thumb]} />
          </Animated.View>
        </View>
      </GestureDetector>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { width: 60, height: 48, alignItems: 'center', justifyContent: 'center' },
  center: { width: 60, height: 48, alignItems: 'center', justifyContent: 'center' },
  track: { width: WIDTH, height: HEIGHT, borderRadius: HEIGHT / 2 },
  thumb: {
    position: 'absolute',
    top: PADDING,
    height: DIAMETER,
    borderRadius: DIAMETER / 2,
  },
});
