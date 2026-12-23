// ---nihi
// title: Dial Knob
// description: A round knob that turns with the finger and lights up the marks it passes.
// category: inputs
// tags: knob, dial, volume, temperature, thermostat, rotary, audio, smart home
// use: Smart home and audio controls, where a round control matches the real device.
// avoid: Precision matters, or space is tight. Use Elastic Slider.
// keys: Arrow Right or Up = One step more | Arrow Left or Down = One step less
// a11y: One adjustable control, usable without a circular gesture.
// motion: The pointer follows the finger's angle and springs onto the nearest step.
// ---

import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View, type AccessibilityActionEvent, type KeyDownEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

const SWEEP = Math.PI * 1.5;
const START = Math.PI * 0.75;
const AnimatedLine = Animated.createAnimatedComponent(Line);

/** A #RRGGBB color at an opacity, as rgba(). */
function faded(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Mixes two #RRGGBB colors, t of the way from a to b. */
function mix(a: string, b: string, t: number): string {
  const x = parseInt(a.slice(1, 7), 16);
  const y = parseInt(b.slice(1, 7), 16);
  const channel = (shift: number) => Math.round(((x >> shift) & 255) * (1 - t) + ((y >> shift) & 255) * t);
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

export interface DialKnobProps {
  /** The current value. */
  value: number;
  /** Called with the value of each new step. */
  onValueChange: (value: number) => void;
  /** What the knob controls, read by screen readers. */
  accessibilityLabel: string;
  /** Value at the lower left. Defaults to 0. */
  min?: number;
  /** Value at the lower right. Defaults to 100. */
  max?: number;
  /** Number of steps between min and max. Defaults to 28. */
  steps?: number;
  /** Diameter. Defaults to 220. */
  size?: number;
  /** Turns the value into the text in the middle. */
  formatValue?: (value: number) => string;
}

/**
 * A knob for a value between `min` and `max`.
 *
 * ```tsx
 * <DialKnob
 *   value={degrees}
 *   min={14}
 *   max={28}
 *   accessibilityLabel="Temperature"
 *   formatValue={(value) => `${Math.round(value)}°`}
 *   onValueChange={setDegrees}
 * />
 * ```
 */
export function DialKnob({
  value,
  onValueChange,
  accessibilityLabel,
  min = 0,
  max = 100,
  steps = 28,
  size = 220,
  formatValue,
}: DialKnobProps) {
  const theme = useNiHiTheme();
  const [focused, setFocused] = useState(false);
  const unit = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const t = useSpring(unit, { spring: theme.snappy });
  // Turn of the current drag, from 0 to 1, before rounding to a step.
  const turn = useRef(0);
  const latest = useRef({ value, onValueChange });
  latest.current = { value, onValueChange };

  const stepped = (u: number) => min + (Math.round(Math.min(1, Math.max(0, u)) * steps) / steps) * (max - min);
  const set = (u: number) => {
    const next = stepped(u);
    if (Math.abs(next - latest.current.value) < 1e-9) return;
    if (theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    latest.current = { ...latest.current, value: next };
    latest.current.onValueChange(next);
  };
  const nudge = (by: number) => set((latest.current.value - min) / (max - min) + by / steps);
  const text = (v: number) => formatValue?.(v) ?? `${Math.round(v)}`;

  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 0,
    onBegin: () => {
      turn.current = (latest.current.value - min) / (max - min);
    },
    onUpdate: (event) => {
      const nx = event.x - size / 2;
      const ny = event.y - size / 2;
      const bx = nx - event.changeX;
      const by = ny - event.changeY;
      if (Math.hypot(nx, ny) < 12 || Math.hypot(bx, by) < 12) return;
      let angle = Math.atan2(ny, nx) - Math.atan2(by, bx);
      if (angle > Math.PI) angle -= Math.PI * 2;
      if (angle < -Math.PI) angle += Math.PI * 2;
      turn.current = Math.min(1, Math.max(0, turn.current + angle / SWEEP));
      set(turn.current);
    },
  });

  const onKeyDown = (event: KeyDownEvent) => {
    const key = event.nativeEvent.key;
    const by = key === 'ArrowRight' || key === 'ArrowUp' ? 1 : key === 'ArrowLeft' || key === 'ArrowDown' ? -1 : 0;
    if (by === 0) return;
    event.preventDefault();
    nudge(by);
  };

  const radius = size / 2;
  const face = radius - 28;
  const dot = useAnimatedStyle(() => {
    const a = START + SWEEP * t.value;
    return {
      transform: [{ translateX: Math.cos(a) * (face - 15) }, { translateY: Math.sin(a) * (face - 15) }],
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <View
        focusable
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: text(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event: AccessibilityActionEvent) =>
          nudge(event.nativeEvent.actionName === 'increment' ? 1 : -1)
        }
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={onKeyDown}
        style={[styles.knob, { width: size, height: size }]}
      >
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          {Array.from({ length: steps + 1 }, (_, i) => (
            <Tick key={i} at={i / steps} steps={steps} t={t} radius={radius} />
          ))}
        </Svg>
        <View
          style={[
            styles.face,
            {
              width: face * 2,
              height: face * 2,
              borderRadius: face,
              backgroundColor: mix(theme.surface, theme.onSurface, 0.05),
              borderColor: focused ? theme.onSurface : theme.line,
              borderWidth: focused ? 2 : 1,
              boxShadow: `0px 6px 20px ${theme.shadow}`,
            },
          ]}
        />
        <Animated.View style={[styles.dot, { backgroundColor: theme.accent }, dot]} />
        <FitText text={text(value)} width={size * 0.4} color={theme.onSurface} />
      </View>
    </GestureDetector>
  );
}

/** One mark around the edge, lit and lengthened once the pointer reaches it. */
function Tick({ at, steps, t, radius }: { at: number; steps: number; t: SharedValue<number>; radius: number }) {
  const theme = useNiHiTheme();
  const off = faded(theme.onSurface, 0.18);
  const angle = START + SWEEP * at;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const props = useAnimatedProps(() => {
    const lit = Math.min(1, Math.max(0, (t.value - at) * steps + 1));
    const r = radius - 3 - 3 * lit;
    return { x1: radius + cos * r, y1: radius + sin * r, stroke: interpolateColor(lit, [0, 1], [off, theme.accent]) };
  });
  return (
    <AnimatedLine
      animatedProps={props}
      x2={radius + cos * (radius - 15)}
      y2={radius + sin * (radius - 15)}
      strokeWidth={3}
      strokeLinecap="round"
    />
  );
}

/** The value in the middle, shrunk to fit its width like a FittedBox. */
function FitText({ text, width, color }: { text: string; width: number; color: string }) {
  const [natural, setNatural] = useState(0);
  const scale = natural > width ? width / natural : 1;
  return (
    <View style={styles.fit} pointerEvents="none">
      <Text
        onLayout={(event) => setNatural(event.nativeEvent.layout.width)}
        style={[styles.value, { color, transform: [{ scale }] }]}
      >
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  knob: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center', outlineWidth: 0 },
  face: { position: 'absolute' },
  dot: { position: 'absolute', width: 11, height: 11, borderRadius: 5.5 },
  fit: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  value: {
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -1,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
});
