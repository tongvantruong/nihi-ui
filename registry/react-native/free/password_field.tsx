// ---nihi
// title: Password Field
// description: A password field with a reveal button and a strength meter that names what is still missing.
// category: inputs
// tags: password, strength, reveal, sign up, login, security, form
// use: Creating a password. Turn the meter off for signing in.
// avoid: You can offer passkeys or a sign-in link instead.
// keys: Tab = Moves to the reveal button
// a11y: The next missing rule is written out and announced, so strength does not depend on color.
// motion: The meter's bars fill one by one with a spring.
// ---

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';
import { SpringIconButton } from './spring_icon_button';
import { SpringTextField } from './spring_text_field';

/** One requirement of a PasswordField. */
export interface PasswordRule {
  /** What to do, such as "Add a number". Shown while `passes` is false. */
  hint: string;
  /** Whether a password meets the rule. */
  passes: (password: string) => boolean;
}

/** Length, number, mixed case and symbol. */
export const DEFAULT_PASSWORD_RULES: PasswordRule[] = [
  { hint: 'Use at least 10 characters', passes: (p) => p.length >= 10 },
  { hint: 'Add a number', passes: (p) => /\d/.test(p) },
  { hint: 'Mix upper and lower case', passes: (p) => p.toUpperCase() !== p && p.toLowerCase() !== p },
  { hint: 'Add a symbol', passes: (p) => /[^\w\s]/.test(p) },
];

const Visibility: NiHiIcon = ({ color, size }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M12 6c3.79 0 7.17 2.13 8.82 5.5C19.17 14.87 15.79 17 12 17s-7.17-2.13-8.82-5.5C4.83 8.13 8.21 6 12 6m0-2C7 4 2.73 7.11 1 11.5 2.73 15.89 7 19 12 19s9.27-3.11 11-7.5C21.27 7.11 17 4 12 4zm0 5c1.38 0 2.5 1.12 2.5 2.5S13.38 14 12 14s-2.5-1.12-2.5-2.5S10.62 9 12 9m0-2c-2.48 0-4.5 2.02-4.5 4.5S9.52 16 12 16s4.5-2.02 4.5-4.5S14.48 7 12 7z"
    />
  </Svg>
);

export interface PasswordFieldProps {
  /** The password, for a controlled field. */
  value?: string;
  /** Names the field. Defaults to "Password". */
  label?: string;
  /** Whether to show the meter. Defaults to true. */
  showStrength?: boolean;
  /** What the meter checks, in the order the hints appear. Defaults to DEFAULT_PASSWORD_RULES. */
  rules?: PasswordRule[];
  /** Shown once every rule passes. Defaults to "Strong password". */
  strongText?: string;
  /** Called with the password and whether every rule passes. */
  onChange?: (password: string, strong: boolean) => void;
}

/**
 * A field for a new or existing password.
 *
 * ```tsx
 * <PasswordField onChange={(password, strong) => setCanSubmit(strong)} />
 * ```
 */
export function PasswordField({
  value,
  label = 'Password',
  showStrength = true,
  rules = DEFAULT_PASSWORD_RULES,
  strongText = 'Strong password',
  onChange,
}: PasswordFieldProps) {
  const theme = useNiHiTheme();
  const [visible, setVisible] = useState(false);
  const [own, setOwn] = useState('');
  const text = value ?? own;
  const met = rules.filter((rule) => rule.passes(text)).length;
  const missing = rules.find((rule) => !rule.passes(text));
  const color = missing == null ? theme.success : met * 2 >= rules.length ? theme.warning : theme.danger;

  return (
    <View style={styles.column}>
      <SpringTextField
        label={label}
        value={text}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoComplete={showStrength ? 'new-password' : 'current-password'}
        onChange={(next) => {
          setOwn(next);
          onChange?.(
            next,
            rules.every((rule) => rule.passes(next)),
          );
        }}
        suffix={
          <SpringIconButton
            icon={Visibility}
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            filled={false}
            onPress={() => setVisible(!visible)}
          />
        }
      />
      {showStrength && (
        <>
          <View style={styles.bars}>
            {rules.map((rule, i) => (
              <Bar key={rule.hint} on={i < met} color={color} />
            ))}
          </View>
          <Text
            accessibilityLiveRegion={text.length > 0 ? 'polite' : 'none'}
            style={[styles.hint, { color: missing == null ? theme.success : theme.muted }]}
          >
            {missing?.hint ?? strongText}
          </Text>
        </>
      )}
    </View>
  );
}

/** One bar of the meter, filling from the start with a spring. */
function Bar({ on, color }: { on: boolean; color: string }) {
  const theme = useNiHiTheme();
  const t = useSpring(on ? 1 : 0);
  const fill = useAnimatedStyle(() => ({ width: `${Math.min(1, Math.max(0, t.value)) * 100}%` }));
  return (
    <View style={[styles.bar, { backgroundColor: theme.fill }]}>
      <Animated.View style={[styles.barFill, { backgroundColor: color }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: 'stretch' },
  bars: { flexDirection: 'row', gap: 5, marginTop: 12 },
  bar: { flex: 1, height: 5, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%' },
  hint: { fontSize: 14, lineHeight: 20, marginTop: 8 },
});
