// ---nihi
// title: Money Input
// description: A large centered amount that groups its thousands and pops in each new digit.
// category: inputs
// tags: money, amount, currency, payment, transfer, price, cash
// use: The amount is the point of the screen, as in a transfer or a tip.
// avoid: The price is one of many fields. Use Spring Text Field with a number keyboard.
// keys: 0 to 9 = Types digits | Backspace = Removes the last digit
// a11y: Read as one amount with its currency rather than digit by digit.
// motion: New digits rise into place, and the text shrinks to fit long amounts.
// ---

import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

/** Formats cents as "1,234.50". */
export function formatCents(cents: number): string {
  const whole = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+$)/g, ',');
  return `${whole}.${String(cents % 100).padStart(2, '0')}`;
}

export interface MoneyInputProps {
  /** The amount in the smallest unit. */
  cents: number;
  /** Called with the new amount. */
  onValueChange: (cents: number) => void;
  /** Currency sign before the amount. Defaults to "$". */
  symbol?: string;
  /** Larger amounts can't be typed. Defaults to 99999999. */
  maxCents?: number;
  /** What the amount is for, read by screen readers. Defaults to "Amount". */
  accessibilityLabel?: string;
  /** Whether to open the keyboard right away. */
  autoFocus?: boolean;
}

/**
 * Types an amount in cents, so there is no decimal point to get wrong.
 *
 * ```tsx
 * <MoneyInput cents={cents} symbol="€" onValueChange={setCents} />
 * ```
 */
export function MoneyInput({
  cents,
  onValueChange,
  symbol = '$',
  maxCents = 99999999,
  accessibilityLabel = 'Amount',
  autoFocus = false,
}: MoneyInputProps) {
  const theme = useNiHiTheme();
  const [focused, setFocused] = useState(false);
  const [room, setRoom] = useState(0);
  const [natural, setNatural] = useState(0);
  const amount = formatCents(cents);
  // Shrinks long amounts to fit, like a FittedBox.
  const fits = room - 24;
  const scale = fits > 0 && natural > fits ? fits / natural : 1;

  const change = (text: string) => {
    const digits = text.replace(/\D/g, '');
    const next = digits.length === 0 ? 0 : parseInt(digits, 10);
    if (next > maxCents || next === cents) return;
    onValueChange(next);
  };

  return (
    <View style={styles.stage} onLayout={(event) => setRoom(event.nativeEvent.layout.width)}>
      <View
        importantForAccessibility="no-hide-descendants"
        style={[styles.drawn, { borderBottomColor: focused ? theme.accent : theme.line }]}
      >
        <View
          onLayout={(event) => setNatural(event.nativeEvent.layout.width)}
          style={[
            styles.row,
            {
              transform: [{ scale }],
              marginHorizontal: (-natural * (1 - scale)) / 2,
              marginVertical: (-62 * (1 - scale)) / 2,
            },
          ]}
        >
          <Text style={[styles.digit, { color: cents === 0 ? theme.muted : theme.onSurface }]}>{symbol}</Text>
          {amount.split('').map((char, i) => (
            // Counted from the end, so only the new digit moves.
            <Rise key={`${amount.length - i}${char}`}>
              <Text style={[styles.digit, { color: cents === 0 ? theme.muted : theme.onSurface }]}>{char}</Text>
            </Rise>
          ))}
        </View>
      </View>
      {/* The real text field, invisible on top of the drawn amount. */}
      <TextInput
        value={String(cents)}
        onChangeText={change}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus={autoFocus}
        keyboardType="number-pad"
        caretHidden
        contextMenuHidden
        accessibilityLabel={`${accessibilityLabel}, ${symbol}${amount}`}
        style={styles.input}
      />
    </View>
  );
}

/** Slides a new digit up into place. */
function Rise({ children }: { children: ReactNode }) {
  const theme = useNiHiTheme();
  const dy = useSpring(0, { from: 14, spring: theme.snappy });
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: dy.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  stage: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  drawn: { paddingVertical: 8, paddingHorizontal: 12, borderBottomWidth: 2, overflow: 'hidden' },
  row: { flexDirection: 'row', flexShrink: 0 },
  digit: {
    fontSize: 56,
    lineHeight: 62,
    letterSpacing: -1.5,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  input: {
    ...StyleSheet.absoluteFill,
    color: 'transparent',
    backgroundColor: 'transparent',
    fontSize: 1,
    outlineWidth: 0,
  },
});
