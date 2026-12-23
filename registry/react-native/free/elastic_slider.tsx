// ---nihi
// title: Elastic Slider
// description: A slider that thickens under the finger and stretches like rubber when dragged past either end.
// category: inputs
// tags: slider, range, volume, brightness, spring, rubber band, haptics
// use: Volume, brightness and other values where the feeling matters more than the number.
// avoid: People need an exact number. Use Quantity Stepper or Ruler Slider.
// keys: Arrow keys = Change the value
// a11y: Announced as a slider with its label and value.
// motion: The track thickens on touch and stretches past either end.
// ---

import { useEffect, useRef, useState } from 'react';
import {
  I18nManager,
  Platform,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type KeyDownEvent,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

/** Room on each side for the bar to stretch into, and its stretch limit. */
const GUTTER = 16;
const HEIGHT = 48;

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no ring. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

/** A #RRGGBB color at an opacity, as rgba(). Other colors are returned as they are. */
function faded(color: string, alpha: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  const n = parseInt(color.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export interface ElasticSliderProps {
  /** The current value, between min and max. */
  value: number;
  /** Called while the value changes. Leave it out to disable the slider. */
  onValueChange?: (value: number) => void;
  /** Called once with the last value when a drag ends. */
  onChangeEnd?: (value: number) => void;
  /** The lowest value. Defaults to 0. */
  min?: number;
  /** The highest value. Defaults to 1. */
  max?: number;
  /** Number of equal steps. Leave it out to allow any value. */
  divisions?: number;
  /** What the slider controls, read by screen readers. */
  accessibilityLabel?: string;
  /** Formats values for screen readers. Defaults to a percentage. */
  formatValue?: (value: number) => string;
  /** Fill color. Defaults to the theme's accent. */
  activeColor?: string;
  /** Color of the unfilled part. Defaults to a faded theme track. */
  inactiveColor?: string;
}

/**
 * A spring-driven slider with rubber-band ends.
 *
 * It is controlled: update `value` when `onValueChange` is called. Dragging
 * is relative, so grabbing the bar anywhere never makes the value jump, while
 * a tap moves to the tapped point. Arrow keys, Home and End work when focused.
 *
 * ```tsx
 * <ElasticSlider value={volume} accessibilityLabel="Volume" onValueChange={setVolume} />
 * ```
 */
export function ElasticSlider({
  value,
  onValueChange,
  onChangeEnd,
  min = 0,
  max = 1,
  divisions,
  accessibilityLabel,
  formatValue,
  activeColor,
  inactiveColor,
}: ElasticSliderProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const rtl = I18nManager.isRTL;
  const enabled = onValueChange != null;
  const [total, setTotal] = useState(0);
  const [focused, setFocused] = useState(false);
  const width = Math.max(1, total - GUTTER * 2);

  const fraction = (v: number) => (v - min) / (max - min);
  const snap = (f: number) => {
    const clamped = Math.min(1, Math.max(0, f));
    return divisions == null ? clamped : Math.round(clamped * divisions) / divisions;
  };
  const valueAt = (f: number) => min + snap(f) * (max - min);
  // Keyboard and screen reader increment, as a track fraction.
  const step = 1 / (divisions ?? 20);

  /** Fill amount from 0 to 1. */
  const fill = useSharedValue(fraction(value));
  /** Points stretched past an end: negative at the start, positive at the end. */
  const stretch = useSharedValue(0);
  /** How far the bar is pressed, from 0 to 1. */
  const press = useSharedValue(0);
  const dragging = useSharedValue(false);
  /** Unclamped drag position in track fractions. */
  const raw = useSharedValue(0);
  const lastSent = useRef(value);
  const latest = useRef({ value, onValueChange, onChangeEnd });
  latest.current = { value, onValueChange, onChangeEnd };

  const settleFill = () => {
    const target = fraction(latest.current.value);
    fill.value = still ? target : withSpring(target, theme.snappy);
  };

  useEffect(() => {
    if (!dragging.value && fill.value !== fraction(value)) settleFill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, min, max]);

  const send = (f: number) => {
    const next = valueAt(f);
    if (next === lastSent.current) return;
    lastSent.current = next;
    if (divisions != null && theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    latest.current.onValueChange?.(next);
  };
  /** Moves to a fraction in one step, for taps, keys and screen readers. */
  const jumpTo = (f: number) => {
    if (latest.current.onValueChange == null) return;
    lastSent.current = latest.current.value;
    send(f);
    latest.current.onChangeEnd?.(valueAt(f));
  };
  const startDrag = () => {
    lastSent.current = latest.current.value;
  };
  const bump = () => {
    if (theme.haptics && Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };
  const endDrag = (f: number) => {
    latest.current.onChangeEnd?.(valueAt(f));
    // Lets the parent apply the last value before snapping to it.
    requestAnimationFrame(() => {
      if (!dragging.value) settleFill();
    });
  };

  const snappy = theme.snappy;
  const bouncy = theme.bouncy;
  const pan = usePanGesture({
    enabled,
    activeOffsetX: [-6, 6],
    failOffsetY: [-12, 12],
    onActivate: () => {
      'worklet';
      dragging.value = true;
      cancelAnimation(fill);
      raw.value = fill.value;
      press.value = still ? 1 : withSpring(1, snappy);
      runOnJS(startDrag)();
    },
    onUpdate: (event) => {
      'worklet';
      const wasInside = raw.value >= 0 && raw.value <= 1;
      raw.value += (rtl ? -event.changeX : event.changeX) / width;
      const clamped = Math.min(1, Math.max(0, raw.value));
      fill.value = clamped;
      // Resistance grows with distance and never exceeds the gutter.
      const past = (raw.value - clamped) * width;
      stretch.value = still ? 0 : Math.sign(past) * GUTTER * (1 - 1 / ((Math.abs(past) * 0.4) / GUTTER + 1));
      if (wasInside && past !== 0) runOnJS(bump)();
      runOnJS(send)(clamped);
    },
    onFinalize: () => {
      'worklet';
      if (!dragging.value) return;
      dragging.value = false;
      press.value = still ? 0 : withSpring(0, snappy);
      stretch.value = still ? 0 : withSpring(0, bouncy);
      runOnJS(endDrag)(fill.value);
    },
  });
  const tap = useTapGesture({
    enabled,
    onBegin: () => {
      'worklet';
      press.value = still ? 1 : withSpring(1, snappy);
    },
    onFinalize: (event) => {
      'worklet';
      if (dragging.value) return;
      press.value = still ? 0 : withSpring(0, snappy);
      if (event.canceled) return;
      const x = (event.x - GUTTER) / width;
      runOnJS(jumpTo)(rtl ? 1 - x : x);
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  const onKeyDown = (event: KeyDownEvent) => {
    if (!enabled) return;
    const current = fraction(value);
    const forward = rtl ? -step : step;
    const target = {
      ArrowRight: current + forward,
      ArrowLeft: current - forward,
      ArrowUp: current + step,
      ArrowDown: current - step,
      Home: 0,
      End: 1,
    }[event.nativeEvent.key];
    if (target == null) return;
    event.preventDefault();
    jumpTo(target);
  };

  const describe = (f: number) => {
    const v = valueAt(f);
    return formatValue?.(v) ?? `${Math.round(fraction(v) * 100)}%`;
  };
  const current = fraction(value);

  const active = activeColor ?? theme.accent;
  const inactive = inactiveColor ?? faded(theme.track, 0.35);
  const bar = useAnimatedStyle(() => {
    const pull = stretch.value;
    // The bar thins as it stretches, as if its volume stayed the same.
    const h = 14 + 8 * press.value - 6 * (Math.abs(pull) / GUTTER);
    const left = GUTTER + Math.min(0, pull);
    const right = total - GUTTER + Math.max(0, pull);
    return {
      [rtl ? 'right' : 'left']: left,
      width: right - left,
      top: (HEIGHT - h) / 2,
      height: h,
      borderRadius: h / 2,
    };
  });
  const filled = useAnimatedStyle(() => ({ width: `${Math.min(1, Math.max(0, fill.value)) * 100}%` }));
  const ring = useAnimatedStyle(() => {
    const pull = stretch.value;
    const h = 14 + 8 * press.value - 6 * (Math.abs(pull) / GUTTER);
    const left = GUTTER + Math.min(0, pull);
    return {
      [rtl ? 'right' : 'left']: left - 4,
      width: total - GUTTER + Math.max(0, pull) - left + 8,
      top: (HEIGHT - h) / 2 - 4,
      height: h + 8,
      borderRadius: h / 2 + 4,
    };
  });

  return (
    <GestureDetector gesture={gesture}>
      <View
        focusable={enabled}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: describe(current) }}
        accessibilityState={{ disabled: !enabled }}
        accessibilityActions={enabled ? [{ name: 'increment' }, { name: 'decrement' }] : []}
        onAccessibilityAction={(event: AccessibilityActionEvent) =>
          jumpTo(current + (event.nativeEvent.actionName === 'increment' ? step : -step))
        }
        onFocus={(event) => setFocused(keyboardFocus(event))}
        onBlur={() => setFocused(false)}
        onKeyDown={onKeyDown}
        onLayout={(event) => setTotal(event.nativeEvent.layout.width)}
        style={[styles.slider, { opacity: enabled ? 1 : 0.4, cursor: enabled ? 'pointer' : 'auto' }]}
      >
        {total > 0 && (
          <>
            <Animated.View style={[styles.bar, { backgroundColor: inactive }, bar]}>
              <Animated.View
                style={[styles.fill, rtl ? styles.end : styles.start, { backgroundColor: active }, filled]}
              />
            </Animated.View>
            {divisions != null &&
              width / divisions >= 8 &&
              Array.from({ length: divisions + 1 }, (_, i) => (
                <Tick
                  key={i}
                  at={i / divisions}
                  total={total}
                  stretch={stretch}
                  rtl={rtl}
                  color={faded(theme.onSurface, 0.45)}
                />
              ))}
            {focused && <Animated.View style={[styles.ring, { borderColor: theme.onSurface }, ring]} />}
          </>
        )}
      </View>
    </GestureDetector>
  );
}

/** A step dot below the bar, lined up with the edge of the fill and kept inside the rounded ends. */
function Tick({
  at,
  total,
  stretch,
  rtl,
  color,
}: {
  at: number;
  total: number;
  stretch: SharedValue<number>;
  rtl: boolean;
  color: string;
}) {
  const place = useAnimatedStyle(() => {
    const left = GUTTER + Math.min(0, stretch.value);
    const right = total - GUTTER + Math.max(0, stretch.value);
    const x = Math.min(right - 3, Math.max(left + 3, left + (right - left) * at));
    return { [rtl ? 'right' : 'left']: x - 1.5 };
  });
  return <Animated.View style={[styles.tick, { backgroundColor: color }, place]} />;
}

const styles = StyleSheet.create({
  slider: { alignSelf: 'stretch', height: HEIGHT, outlineWidth: 0 },
  bar: { position: 'absolute', overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, bottom: 0 },
  start: { left: 0 },
  end: { right: 0 },
  tick: { position: 'absolute', bottom: 3.5, width: 3, height: 3, borderRadius: 1.5 },
  ring: { position: 'absolute', borderWidth: 2 },
});
