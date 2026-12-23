// ---nihi
// title: Number Pad
// description: A large in-app keypad for codes and amounts, with a delete key that repeats while held.
// category: inputs
// tags: keypad, number pad, pin, passcode, amount, calculator, payment
// use: Passcodes and payment screens, where the system keyboard would cover the content.
// avoid: The number sits in a form with other fields. Use the system number keyboard.
// keys: 0 to 9 = Types a digit | Backspace = Deletes one
// motion: Each key sinks and a soft circle flashes under it.
// ---

import { useEffect, useRef, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View, type KeyDownEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';

/** Native layout follows the app's direction; the web build only reads the page's. */
const LTR = Platform.OS === 'web' ? null : ({ direction: 'ltr' } as const);

export interface NumberPadProps {
  /** The digits typed so far. */
  value: string;
  /** Called with the new digits. */
  onValueChange: (value: string) => void;
  /** The most digits that can be typed. Defaults to 12. */
  maxLength?: number;
  /** Fills the empty spot beside zero, for example with a Face ID button. */
  leading?: ReactNode;
}

/**
 * A keypad that edits a string of digits.
 *
 * ```tsx
 * <NumberPad value={code} maxLength={6} onValueChange={setCode} />
 * ```
 */
export function NumberPad({ value, onValueChange, maxLength = 12, leading }: NumberPadProps) {
  const theme = useNiHiTheme();
  // The newest value and callback, for the repeating delete timer.
  const latest = useRef({ value, onValueChange });
  latest.current = { value, onValueChange };
  const repeat = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopRepeat = () => {
    if (repeat.current != null) {
      clearTimeout(repeat.current);
      clearInterval(repeat.current);
      repeat.current = null;
    }
  };
  useEffect(() => stopRepeat, []);

  const type = (digit: string) => {
    if (value.length < maxLength) onValueChange(value + digit);
  };
  const remove = () => {
    const { value: now, onValueChange: send } = latest.current;
    if (now.length > 0) send(now.slice(0, -1));
  };

  const onKeyDown = (event: KeyDownEvent) => {
    const key = event.nativeEvent.key;
    if (key === 'Backspace') remove();
    else if (/^\d$/.test(key)) type(key);
  };

  const key = (child: ReactNode, label: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityLabel={label} radius={32} scale={0.88} haptics style={styles.cell}>
      <View style={[styles.key, { backgroundColor: theme.fill }]}>{child}</View>
    </Pressable>
  );
  const digit = (d: string) => (
    <View key={d} style={styles.cell}>
      {key(
        <Text maxFontSizeMultiplier={1.6} style={[styles.digit, { color: theme.onSurface }]}>
          {d}
        </Text>,
        d,
        () => type(d),
      )}
    </View>
  );

  return (
    // Keypads keep 1 2 3 in the same order in every language.
    <View focusable onKeyDown={onKeyDown} style={[styles.pad, LTR]}>
      {['123', '456', '789'].map((row) => (
        <View key={row} style={styles.row}>
          {row.split('').map(digit)}
        </View>
      ))}
      <View style={styles.row}>
        <View style={styles.cell}>{leading}</View>
        {digit('0')}
        <View
          style={styles.cell}
          onPointerDown={() => {
            stopRepeat();
            repeat.current = setTimeout(() => {
              repeat.current = setInterval(remove, 90);
            }, 450);
          }}
          onPointerUp={stopRepeat}
          onPointerCancel={stopRepeat}
          onPointerLeave={stopRepeat}
        >
          {key(
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path
                fill={theme.onSurface}
                d="M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.9.89 1.59.89h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H7.07L2.4 12l4.66-7H22v14zm-11.59-2L14 13.41 17.59 17 19 15.59 15.41 12 19 8.41 17.59 7 14 10.59 10.41 7 9 8.41 12.59 12 9 15.59z"
              />
            </Svg>,
            'Delete',
            remove,
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { alignSelf: 'center', maxWidth: 320, width: '100%', gap: 10, outlineWidth: 0 },
  row: { flexDirection: 'row', gap: 10 },
  cell: { flex: 1 },
  key: { height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 26, lineHeight: 32, fontWeight: '500' },
});
