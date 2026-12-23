// ---nihi
// title: Rolling Number
// description: A number whose digits roll like an odometer, up when it grows and down when it shrinks.
// category: display
// tags: number, counter, ticker, odometer, price, balance, statistic
// use: Prices, balances and counters that change while people watch.
// avoid: The number changes many times per second.
// a11y: Read as one number, never digit by digit.
// motion: Digits roll up when the number grows and down when it shrinks.
// ---

import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

/** Flutter's easeOutCubic, for the width as digits come and go. */
const OUT_CUBIC = Easing.bezier(0.215, 0.61, 0.355, 1);
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export interface RollingNumberProps {
  /** The number to show. */
  value: number;
  /** Turns the value into text. Defaults to plain digits. Every digit in it must come from the value itself. */
  format?: (value: number) => string;
  /** Text style. Defaults to the theme's onSurface at 14 points. */
  style?: StyleProp<TextStyle>;
}

/**
 * Shows `value` and rolls to the new one whenever it changes.
 *
 * `format` turns the value into text, for example to add separators or a
 * currency:
 *
 * ```tsx
 * <RollingNumber
 *   value={minutes}
 *   format={(v) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`}
 *   style={{ fontSize: 48 }}
 * />
 * ```
 */
export function RollingNumber({ value, format, style }: RollingNumberProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const text = format?.(value) ?? `${value}`;
  const flat: TextStyle = StyleSheet.flatten([{ color: theme.onSurface, fontSize: 14 }, style]) ?? {};
  const textStyle: TextStyle = { ...flat, lineHeight: flat.lineHeight ?? (flat.fontSize ?? 14) * 1.45 };
  const [sizes, setSizes] = useState<Record<string, { width: number; height: number }>>({});
  const others = Array.from(new Set(text.split('').filter((c) => !DIGITS.includes(c))));
  const measuring = [...DIGITS, ...others].filter((c) => sizes[c] == null);

  // Every digit gets the width of the widest, so nothing shifts sideways.
  const cell = DIGITS.reduce(
    (best, d) => ({
      width: Math.max(best.width, sizes[d]?.width ?? 0),
      height: Math.max(best.height, sizes[d]?.height ?? 0),
    }),
    { width: 0, height: 0 },
  );
  const measured = measuring.length === 0;

  // Built from the right, so the ones stay the ones as digits are added.
  const cells: { key: string; char: string; digit: number | null }[] = [];
  let place = 0;
  for (const char of text.split('').reverse()) {
    if (DIGITS.includes(char)) {
      cells.push({ key: `d${place}`, char, digit: Number(char) });
      place++;
    } else {
      cells.push({ key: `${char}${place}`, char, digit: null });
    }
  }
  cells.reverse();
  const total = cells.reduce((sum, c) => sum + (c.digit == null ? (sizes[c.char]?.width ?? 0) : cell.width), 0);

  const width = useSharedValue(total);
  const first = useRef(true);
  useEffect(() => {
    if (!measured) return;
    if (first.current || still) width.value = total;
    else width.value = withTiming(total, { duration: 250, easing: OUT_CUBIC });
    first.current = false;
  }, [total, measured, still]);

  const box = useAnimatedStyle(() => ({ width: width.value }));
  const row = useAnimatedStyle(() => ({ left: (width.value - total) / 2 }));

  return (
    <View accessible accessibilityLabel={text}>
      {measuring.length > 0 && (
        <View style={styles.measure} pointerEvents="none">
          {measuring.map((c) => (
            <Text
              key={c}
              style={textStyle}
              onLayout={(e) => {
                const { width: w, height: h } = e.nativeEvent.layout;
                setSizes((s) => ({ ...s, [c]: { width: w, height: h } }));
              }}
            >
              {c}
            </Text>
          ))}
        </View>
      )}
      {measured ? (
        <Animated.View style={[{ height: cell.height }, box]}>
          <Animated.View style={[styles.row, { width: total, height: cell.height }, row]}>
            {cells.map((c) =>
              c.digit == null ? (
                <Text key={c.key} style={textStyle}>
                  {c.char}
                </Text>
              ) : (
                <Digit
                  key={c.key}
                  value={value}
                  digit={c.digit}
                  width={cell.width}
                  height={cell.height}
                  style={textStyle}
                />
              ),
            )}
          </Animated.View>
        </Animated.View>
      ) : (
        <Text style={[textStyle, styles.hidden]}>{text}</Text>
      )}
    </View>
  );
}

/** One wheel of digits. Its position is in digits: 7 shows at 7, 17, 27 and so on. */
function Digit({
  value,
  digit,
  width,
  height,
  style,
}: {
  value: number;
  digit: number;
  width: number;
  height: number;
  style: TextStyle;
}) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const wheel = useSharedValue(digit);
  const last = useRef({ digit, value, target: digit });
  const [range, setRange] = useState({ from: digit, to: digit });

  useEffect(() => {
    const before = last.current;
    if (before.digit === digit) {
      last.current = { ...before, value };
      return;
    }
    // Rolls to the next matching digit in the direction of change, so a big
    // jump doesn't spin the wheel hundreds of times.
    const up = Math.abs(value) >= Math.abs(before.value);
    const distance = (((digit - before.target) % 10) + 10) % 10;
    const target = before.target + (up ? distance : distance - 10);
    last.current = { digit, value, target };
    const now = wheel.value;
    wheel.value = still ? target : withSpring(target, theme.smooth);
    setRange({ from: Math.floor(Math.min(target, now)), to: Math.ceil(Math.max(target, now)) });
  }, [digit, value]);

  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      {/* Every digit the wheel can pass on this roll, each placed by the wheel's position. */}
      {Array.from({ length: range.to - range.from + 3 }, (_, i) => range.from - 1 + i).map((n) => (
        <Face key={n} n={n} wheel={wheel} height={height} style={style} />
      ))}
    </View>
  );
}

function Face({
  n,
  wheel,
  height,
  style,
}: {
  n: number;
  wheel: SharedValue<number>;
  height: number;
  style: TextStyle;
}) {
  const placed = useAnimatedStyle(() => {
    const offset = n - wheel.value;
    return { top: offset * height, opacity: Math.abs(offset) < 1 ? 1 : 0 };
  });
  return <Animated.Text style={[style, styles.face, { height }, placed]}>{`${((n % 10) + 10) % 10}`}</Animated.Text>;
}

const styles = StyleSheet.create({
  measure: { position: 'absolute', opacity: 0, flexDirection: 'row' },
  hidden: { opacity: 0 },
  row: { position: 'absolute', top: 0, flexDirection: 'row' },
  face: { position: 'absolute', left: 0, right: 0, textAlign: 'center' },
});
