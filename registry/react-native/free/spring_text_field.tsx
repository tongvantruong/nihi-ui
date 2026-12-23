// ---nihi
// title: Spring Text Field
// description: A text field whose label floats up on focus and whose error slides in with a shake.
// category: inputs
// tags: text field, input, form, label, error, validation, email
// use: Any single line of text in a form.
// avoid: People type a code from a message. Use Pin Input. | They search. Use Search Field.
// keys: Tab = Moves to the next field
// a11y: The label stays visible after typing, and the error is announced when it appears.
// motion: The label springs above the text. A new error shakes the field once.
// ---

import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import {
  AccessibilityInfo,
  I18nManager,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  View,
  type ReturnKeyTypeOptions,
  type TextInputKeyPressEvent,
  type TextInputProps,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

export interface SpringTextFieldProps {
  /** Names the field, inside it and then above the text. */
  label: string;
  /** The text, for a controlled field. Leave it out and the field keeps its own. */
  value?: string;
  /** The first text of an uncontrolled field. */
  defaultValue?: string;
  /** A hint under the field, hidden while there is an error. */
  helper?: string;
  /** What is wrong and how to fix it. Leave it out when the text is fine. */
  error?: string | null;
  /** Shown before the text. */
  prefix?: ReactNode;
  /** Shown after the text, such as an icon button. */
  suffix?: ReactNode;
  /** Called on every change, with the text after `format`. */
  onChange?: (text: string) => void;
  /** Called when the keyboard's action key is pressed. */
  onSubmit?: (text: string) => void;
  /** Called when the field gains focus. */
  onFocus?: () => void;
  /** Called when the field loses focus. */
  onBlur?: () => void;
  /** Called for each key on a hardware keyboard, for shortcuts such as arrows. */
  onKeyPress?: (event: TextInputKeyPressEvent) => void;
  /** Restricts or reshapes what is typed: gets the new text and returns the text to keep. */
  format?: (text: string) => string;
  /** The most characters that can be typed. */
  maxLength?: number;
  /** Which keyboard to show. */
  keyboardType?: TextInputProps['keyboardType'];
  /** The keyboard's action key. */
  returnKeyType?: ReturnKeyTypeOptions;
  /** Lets the system fill the field, for example with "email". */
  autoComplete?: TextInputProps['autoComplete'];
  /** Capitalization of typed text. Defaults to the platform's. */
  autoCapitalize?: TextInputProps['autoCapitalize'];
  /** Hides the text, for passwords. */
  secureTextEntry?: boolean;
  /** Whether the text can be changed. Defaults to true. */
  enabled?: boolean;
  /** Focuses the field when it first appears. */
  autoFocus?: boolean;
  /** Gives access to the text input, for example to focus it. */
  ref?: Ref<TextInputInstance>;
}

/**
 * A single-line text field with a floating label.
 *
 * ```tsx
 * <SpringTextField
 *   label="Email"
 *   value={email}
 *   onChange={setEmail}
 *   error={emailError}
 *   keyboardType="email-address"
 *   autoComplete="email"
 * />
 * ```
 */
export function SpringTextField({
  label,
  value,
  defaultValue,
  helper,
  error,
  prefix,
  suffix,
  onChange,
  onSubmit,
  onFocus,
  onBlur,
  onKeyPress,
  format,
  maxLength,
  keyboardType,
  returnKeyType,
  autoComplete,
  autoCapitalize,
  secureTextEntry = false,
  enabled = true,
  autoFocus,
  ref,
}: SpringTextFieldProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const [own, setOwn] = useState(defaultValue ?? '');
  const [focused, setFocused] = useState(false);
  const text = value ?? own;
  const hasError = error != null;
  const note = error ?? helper;

  // A new error pushes the field one unit back, and it springs home through three swings.
  const shake = useSharedValue(0);
  const lastError = useRef(error);
  useEffect(() => {
    if (error != null && error !== lastError.current) {
      AccessibilityInfo.announceForAccessibility(error);
      if (!still) {
        shake.value = shake.value - 1;
        shake.value = withSpring(0, theme.snappy);
      }
    }
    lastError.current = error;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);
  const shaking = useAnimatedStyle(() => ({
    transform: [{ translateX: Math.sin(shake.value * Math.PI * 6) * 8 }],
  }));

  const up = useSpring(focused || text.length > 0 ? 1 : 0, { spring: theme.snappy });
  const floating = useAnimatedStyle(() => ({
    transform: [{ translateY: -12 * up.value }, { scale: 1 - 0.22 * up.value }],
  }));

  const border = hasError ? theme.danger : focused ? theme.accent : 'transparent';
  const box = useAnimatedStyle(() => ({
    borderColor: still ? border : withTiming(border, { duration: 160 }),
  }));

  const change = (next: string) => {
    const kept = format ? format(next) : next;
    if (value == null) setOwn(kept);
    onChange?.(kept);
  };

  return (
    <Animated.View style={[styles.column, shaking]}>
      <Animated.View
        style={[
          styles.box,
          { backgroundColor: theme.fill, borderRadius: theme.radiusMedium, paddingRight: suffix == null ? 16 : 6 },
          box,
        ]}
      >
        {prefix}
        <View style={styles.stack}>
          <View style={styles.labelLayer} pointerEvents="none" importantForAccessibility="no-hide-descendants">
            <Animated.Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  color: hasError ? theme.danger : theme.muted,
                  transformOrigin: I18nManager.isRTL ? 'right center' : 'left center',
                },
                floating,
              ]}
            >
              {label}
            </Animated.Text>
          </View>
          <View style={styles.inputLayer}>
            <TextInput
              ref={ref}
              value={text}
              onChangeText={change}
              onSubmitEditing={() => onSubmit?.(text)}
              onFocus={() => {
                setFocused(true);
                onFocus?.();
              }}
              onBlur={() => {
                setFocused(false);
                onBlur?.();
              }}
              onKeyPress={onKeyPress}
              editable={enabled}
              autoFocus={autoFocus}
              maxLength={maxLength}
              keyboardType={keyboardType}
              returnKeyType={returnKeyType}
              autoComplete={autoComplete}
              autoCapitalize={autoCapitalize}
              secureTextEntry={secureTextEntry}
              accessibilityLabel={label}
              accessibilityHint={error ?? undefined}
              cursorColor={theme.accent}
              selectionColor={theme.accent}
              style={[styles.input, { color: theme.onSurface }]}
            />
          </View>
        </View>
        {suffix}
      </Animated.View>
      {note != null && (
        <Text
          accessibilityLiveRegion={hasError ? 'polite' : 'none'}
          style={[styles.note, { color: hasError ? theme.danger : theme.muted }]}
        >
          {note}
        </Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: 'stretch' },
  box: {
    minHeight: 60,
    paddingLeft: 16,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stack: { flex: 1, justifyContent: 'center' },
  labelLayer: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
  label: { fontSize: 16, lineHeight: 23 },
  inputLayer: { paddingTop: 18 },
  input: {
    fontSize: 16,
    lineHeight: 24,
    height: 36,
    paddingVertical: 6,
    paddingHorizontal: 0,
    outlineWidth: 0,
  },
  note: { fontSize: 14, lineHeight: 20, paddingHorizontal: 16, paddingTop: 6 },
});
