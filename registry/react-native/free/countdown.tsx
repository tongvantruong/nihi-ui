// ---nihi
// title: Countdown
// description: Days, hours, minutes and seconds in tiles whose digits drop in as time runs out.
// category: display
// tags: countdown, timer, launch, sale, clock, deadline, event
// use: A real deadline, such as a sale or the start of an event.
// avoid: The deadline is made up to add pressure.
// a11y: Read as a sentence, and not again every second.
// motion: A digit only moves when it changes.
// ---

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

/** A CSS-style cubic Bézier curve at t, as Flutter's Cubic curves. Runs on either thread. */
function cubic(x1: number, y1: number, x2: number, y2: number, t: number): number {
  'worklet';
  const at = (s: number, a: number, b: number) => 3 * a * s * (1 - s) * (1 - s) + 3 * b * s * s * (1 - s) + s * s * s;
  let lo = 0;
  let hi = 1;
  let s = t;
  for (let i = 0; i < 24; i++) {
    const x = at(s, x1, x2);
    if (Math.abs(x - t) < 1e-5) break;
    if (x < t) lo = s;
    else hi = s;
    s = (lo + hi) / 2;
  }
  return at(s, y1, y2);
}
const DIGIT = 34;
const DIGIT_HEIGHT = DIGIT * 1.2;

export interface CountdownProps {
  /** The deadline. */
  until: Date;
  /** Called once when it is reached. */
  onDone?: () => void;
}

const remaining = (until: Date) => Math.max(0, until.getTime() - Date.now());

/**
 * Counts down to a moment.
 *
 * ```tsx
 * <Countdown until={sale.endsAt} onDone={refresh} />
 * ```
 */
export function Countdown({ until, onDone }: CountdownProps) {
  const [left, setLeft] = useState(() => remaining(until));
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Wakes exactly when the next second starts, so it never drifts.
    const schedule = (now: number) => {
      if (now === 0) return;
      timer = setTimeout(
        () => {
          const next = remaining(until);
          setLeft(next);
          if (next === 0) done.current?.();
          schedule(next);
        },
        (now % 1000) + 5,
      );
    };
    const now = remaining(until);
    setLeft(now);
    schedule(now);
    return () => clearTimeout(timer);
  }, [until.getTime()]);

  const seconds = Math.floor(left / 1000);
  const days = Math.floor(seconds / 86400);
  const parts: [number, string][] = [
    ...(days > 0 ? [[days, 'days'] as [number, string]] : []),
    [Math.floor(seconds / 3600) % 24, 'hours'],
    [Math.floor(seconds / 60) % 60, 'min'],
    [seconds % 60, 'sec'],
  ];
  const spoken = parts
    .slice(0, -1)
    .map(([value, unit]) => `${value} ${unit}`)
    .join(' ');

  return (
    <View accessible accessibilityLabel={spoken}>
      <FitDown>
        <View style={styles.row}>
          {parts.map(([value, unit]) => (
            <Tile key={unit} value={value} unit={unit} />
          ))}
        </View>
      </FitDown>
    </View>
  );
}

/** Shrinks its child to the available width, never grows it, like Flutter's FittedBox(scaleDown). */
function FitDown({ children }: { children: ReactNode }) {
  const [room, setRoom] = useState(0);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const scale = room > 0 && size.width > room ? room / size.width : 1;
  return (
    <View style={styles.fit} onLayout={(e) => setRoom(e.nativeEvent.layout.width)}>
      <View
        style={{ flexShrink: 0, transform: [{ scale }], marginVertical: (-size.height * (1 - scale)) / 2 }}
        onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        {children}
      </View>
    </View>
  );
}

function Tile({ value, unit }: { value: number; unit: string }) {
  const theme = useNiHiTheme();
  return (
    <View style={[styles.tile, { backgroundColor: theme.fill, borderRadius: theme.radiusMedium }]}>
      <View style={styles.digits}>
        {`${value}`
          .padStart(2, '0')
          .split('')
          .map((digit, i) => (
            <Digit key={i} digit={digit} />
          ))}
      </View>
      <Text style={{ color: theme.muted, fontSize: 14, lineHeight: 14 * 1.45 }}>{unit}</Text>
    </View>
  );
}

/** One digit. A new one drops in from above while the old one rises and fades. */
function Digit({ digit }: { digit: string }) {
  const still = useReducedMotion();
  const [shown, setShown] = useState({ digit, leaving: null as string | null, turn: 0 });
  const enter = useSharedValue(1);

  useEffect(() => {
    if (digit === shown.digit) return;
    setShown((s) => ({ digit, leaving: still ? null : s.digit, turn: s.turn + 1 }));
    if (still) return;
    enter.value = 0;
    enter.value = withTiming(1, { duration: 280 });
    const clear = setTimeout(() => setShown((s) => ({ ...s, leaving: null })), 300);
    return () => clearTimeout(clear);
  }, [digit]);

  return (
    <View>
      <Glyph key={`in${shown.turn}`} digit={shown.digit} t={enter} incoming />
      {shown.leaving != null && <Glyph key={`out${shown.turn}`} digit={shown.leaving} t={enter} incoming={false} />}
    </View>
  );
}

function Glyph({ digit, t, incoming }: { digit: string; t: SharedValue<number>; incoming: boolean }) {
  const theme = useNiHiTheme();
  const style = useAnimatedStyle(() => {
    // Incoming: eased in from above. Outgoing: the same transition run backwards, without the curve.
    const raw = incoming ? t.value : 1 - t.value;
    const shift = incoming ? cubic(0.175, 0.885, 0.32, 1.275, raw) : raw;
    return {
      opacity: Math.min(1, Math.max(0, shift)),
      transform: [{ translateY: -0.7 * DIGIT_HEIGHT * (1 - shift) }],
    };
  });
  return (
    <Animated.Text
      style={[
        incoming ? null : StyleSheet.absoluteFill,
        {
          color: theme.onSurface,
          fontSize: DIGIT,
          lineHeight: DIGIT_HEIGHT,
          fontWeight: '500',
          fontVariant: ['tabular-nums'],
          textAlign: 'center',
        },
        style,
      ]}
    >
      {digit}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  fit: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 8 },
  tile: { minWidth: 76, paddingHorizontal: 12, paddingVertical: 10, alignItems: 'center' },
  digits: { flexDirection: 'row', overflow: 'hidden' },
});
