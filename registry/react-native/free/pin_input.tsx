// ---nihi
// title: Pin Input
// description: Boxes for a one-time code. Digits pop in as you type or paste, and a wrong code shakes.
// category: inputs
// tags: pin, otp, verification code, one-time code, form, input, shake
// use: One-time codes of four to eight digits.
// avoid: Passwords. Use Password Field.
// keys: Digits = Fill the boxes | Backspace = Clears the last one
// a11y: One text field for screen readers, with support for codes from messages.
// motion: Digits pop in, and a wrong code shakes the row.
// ---

import { useEffect, useRef, useState, type Ref } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

/** Codes read left to right in every language. */
const LTR = Platform.OS === 'web' ? null : ({ direction: 'ltr' } as const);

export interface PinInputProps {
  /** Number of digits. Defaults to 6. */
  length?: number;
  /** What the code is, read by screen readers. */
  accessibilityLabel: string;
  /** The code, for a controlled field, for example to clear it. Leave it out and the field keeps its own. */
  value?: string;
  /** Called on every change. */
  onChange?: (code: string) => void;
  /** Called when the last digit is filled in. */
  onComplete?: (code: string) => void;
  /** A message under the boxes. Going from none to a message also shakes. */
  errorText?: string | null;
  /** Whether to show dots instead of digits. */
  obscure?: boolean;
  /** Whether to focus the field when it first appears. */
  autoFocus?: boolean;
  /** Gives access to the hidden text input, for example to focus it. */
  ref?: Ref<TextInputInstance>;
}

/**
 * A field for a short numeric code.
 *
 * One real text field sits behind the boxes, so paste, autofill of texted
 * codes, hardware keyboards and screen readers all work as usual.
 *
 * Set `errorText` to reject a code: the boxes shake and show the message.
 *
 * ```tsx
 * <PinInput
 *   length={6}
 *   accessibilityLabel="Verification code"
 *   errorText={rejected ? 'That code is not right' : null}
 *   onChange={() => setRejected(false)}
 *   onComplete={verify}
 * />
 * ```
 */
export function PinInput({
  length = 6,
  accessibilityLabel,
  value,
  onChange,
  onComplete,
  errorText,
  obscure = false,
  autoFocus = false,
  ref,
}: PinInputProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const [own, setOwn] = useState('');
  const [focused, setFocused] = useState(false);
  const code = value ?? own;
  const error = errorText != null;

  // Sideways offset in points: a push from rest swings past zero and settles again.
  const shake = useSharedValue(0);
  const hadError = useRef(error);
  useEffect(() => {
    if (error && !hadError.current) {
      if (theme.haptics && Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      AccessibilityInfo.announceForAccessibility(errorText);
      if (!still) {
        shake.value = withSpring(0, { mass: 1, stiffness: theme.bouncy.stiffness * 4, damping: 14, velocity: 560 });
      }
    }
    hadError.current = error;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);
  const shaking = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const change = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, length);
    if (value == null) setOwn(digits);
    onChange?.(digits);
    if (digits.length === length) onComplete?.(digits);
  };

  return (
    <View style={styles.column}>
      <View>
        <Animated.View style={[styles.row, LTR, shaking]} importantForAccessibility="no-hide-descendants">
          {Array.from({ length }, (_, i) => {
            // Once every digit is filled in, the last box stays highlighted.
            const active = focused && i === Math.min(code.length, length - 1);
            return (
              <View
                key={i}
                style={[
                  styles.box,
                  {
                    backgroundColor: theme.surface,
                    borderRadius: theme.radiusMedium * 0.75,
                    borderColor: error ? theme.danger : active ? theme.accent : theme.track,
                    borderWidth: active || error ? 2 : 1,
                  },
                ]}
              >
                {i < code.length && <Pop key={`${i}${code[i]}`} text={obscure ? '•' : code[i]!} />}
              </View>
            );
          })}
        </Animated.View>
        {/* Invisible, but it still receives taps, keys and screen readers. */}
        <TextInput
          ref={ref}
          value={code}
          onChangeText={change}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          // Editing always happens at the end of the code.
          selection={{ start: code.length, end: code.length }}
          autoFocus={autoFocus}
          maxLength={length}
          keyboardType="number-pad"
          returnKeyType="done"
          textContentType="oneTimeCode"
          autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
          caretHidden
          accessibilityLabel={accessibilityLabel}
          style={styles.input}
        />
      </View>
      {errorText != null && (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {errorText}
        </Text>
      )}
    </View>
  );
}

/** A digit that scales in once, when first shown. */
function Pop({ text }: { text: string }) {
  const theme = useNiHiTheme();
  const t = useSpring(1, { from: 0.4, spring: theme.bouncy });
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: t.value }] }));
  return (
    <Animated.Text numberOfLines={1} style={[styles.digit, { color: theme.onSurface }, grow]}>
      {text}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  column: { alignItems: 'center', alignSelf: 'center' },
  row: { flexDirection: 'row', gap: 8 },
  box: { width: 48, height: 58, flexShrink: 1, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 24, lineHeight: 29, fontWeight: '500' },
  input: { ...StyleSheet.absoluteFill, opacity: 0, color: 'transparent', outlineWidth: 0 },
  error: { marginTop: 12, fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
