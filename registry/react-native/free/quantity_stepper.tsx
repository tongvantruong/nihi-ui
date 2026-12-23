// ---nihi
// title: Quantity Stepper
// description: Minus and plus around a number that rolls up or down, repeating faster while a button is held.
// category: selection
// tags: stepper, quantity, counter, number, plus, minus, cart, guests
// use: Small whole numbers, such as items in a cart or guests at a table.
// avoid: The range is large. Use Elastic Slider or Number Pad.
// keys: Tab = Moves between minus and plus | Enter or Space = Steps once
// a11y: The current amount is announced after each step.
// motion: The number rolls in the direction it changes.
// ---

import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';

const MINUS = 'M18 13H6c-.55 0-1-.45-1-1s.45-1 1-1h12c.55 0 1 .45 1 1s-.45 1-1 1z';
const PLUS =
  'M18 13h-5v5c0 .55-.45 1-1 1s-1-.45-1-1v-5H6c-.55 0-1-.45-1-1s.45-1 1-1h5V6c0-.55.45-1 1-1s1 .45 1 1v5h5c.55 0 1 .45 1 1s-.45 1-1 1z';

/** Height of the number's line, so the roll travels a fixed distance. */
const LINE = 28;

export interface QuantityStepperProps {
  /** The current amount. */
  value: number;
  /** Called with the requested amount. */
  onValueChange: (value: number) => void;
  /** What is counted, read by screen readers. */
  accessibilityLabel: string;
  /** Smallest amount. Defaults to 0. */
  min?: number;
  /** Largest amount. Defaults to 99. */
  max?: number;
}

/**
 * A number with a minus and a plus button.
 *
 * ```tsx
 * <QuantityStepper
 *   value={guests}
 *   min={1}
 *   max={8}
 *   accessibilityLabel="Guests"
 *   onValueChange={setGuests}
 * />
 * ```
 */
export function QuantityStepper({ value, onValueChange, accessibilityLabel, min = 0, max = 99 }: QuantityStepperProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const [direction, setDirection] = useState(1);
  const [previous, setPrevious] = useState<number | null>(null);
  const progress = useSharedValue(1);
  const repeat = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Held buttons step from timers, so they read the newest props from here.
  const latest = useRef({ value, onValueChange, min, max, accessibilityLabel });
  latest.current = { value, onValueChange, min, max, accessibilityLabel };
  const shown = useRef(value);

  useEffect(() => () => stop(), []);

  // A new value rolls in, and the old one rolls out.
  useEffect(() => {
    if (shown.current === value) return;
    setPrevious(shown.current);
    shown.current = value;
    progress.value = 0;
    progress.value = still ? 1 : withTiming(1, { duration: 240, easing: Easing.linear });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function stop() {
    if (repeat.current != null) clearTimeout(repeat.current);
    repeat.current = null;
  }

  function step(by: number) {
    const now = latest.current;
    const next = now.value + by;
    if (next < now.min || next > now.max) return stop();
    setDirection(by);
    // Counted here as well, so a held button keeps stepping before the parent re-renders.
    now.value = next;
    now.onValueChange(next);
    AccessibilityInfo.announceForAccessibility(`${now.accessibilityLabel}: ${next}`);
  }

  function hold(by: number, delay = 420) {
    stop();
    repeat.current = setTimeout(() => {
      step(by);
      if (repeat.current != null) hold(by, Math.round(Math.min(420, Math.max(50, delay * 0.75))));
    }, delay);
  }

  const entering = useAnimatedStyle(() => {
    const p = progress.value;
    const a = 1 - Math.pow(1 - p, 3);
    return {
      opacity: Math.min(1, Math.max(0, (a - 0.2) / 0.8)),
      transform: [{ translateY: (1 - a) * 0.9 * direction * LINE }],
    };
  });
  const leaving = useAnimatedStyle(() => {
    const q = 1 - progress.value;
    const a = q * q * q;
    return {
      opacity: Math.min(1, Math.max(0, (a - 0.2) / 0.8)),
      transform: [{ translateY: -(1 - a) * 0.9 * direction * LINE }],
    };
  });

  const button = (path: string, by: number, verb: string) => {
    const enabled = value + by >= min && value + by <= max;
    return (
      <View
        onPointerDown={enabled ? () => hold(by) : undefined}
        onPointerUp={stop}
        onPointerCancel={stop}
        onPointerLeave={stop}
      >
        <Pressable
          onPress={enabled ? () => step(by) : undefined}
          accessibilityLabel={`${verb} ${accessibilityLabel}`}
          radius={24}
          scale={0.86}
          haptics
        >
          <View
            style={[
              styles.button,
              { backgroundColor: theme.surface, borderColor: theme.line, opacity: enabled ? 1 : 0.35 },
            ]}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24">
              <Path fill={theme.onSurface} d={path} />
            </Svg>
          </View>
        </Pressable>
      </View>
    );
  };

  const text = [styles.number, { color: theme.onSurface }];
  return (
    <View style={[styles.pill, { backgroundColor: theme.fill }]}>
      {button(MINUS, -1, 'Fewer')}
      <View accessible accessibilityLabel={`${accessibilityLabel}: ${value}`} style={styles.window}>
        {previous != null && (
          <Animated.Text style={[text, styles.layer, leaving]} importantForAccessibility="no">
            {previous}
          </Animated.Text>
        )}
        <Animated.Text style={[text, entering]}>{value}</Animated.Text>
      </View>
      {button(PLUS, 1, 'More')}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', padding: 5, borderRadius: 32 },
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  window: { minWidth: 52, height: 44, overflow: 'hidden', justifyContent: 'center' },
  layer: { position: 'absolute', left: 0, right: 0 },
  number: {
    fontSize: 19,
    lineHeight: LINE,
    fontWeight: '600',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
