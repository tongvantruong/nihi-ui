// ---nihi
// title: Spring Button
// description: A button with four styles, three sizes, icons and a loading state that keeps its width.
// category: buttons
// tags: button, primary, secondary, ghost, danger, cta, submit, loading
// use: The main action of a screen, form or dialog.
// avoid: The action destroys data and needs a pause first. Use Hold Button. | The result should be shown in the button itself. Use Async Button.
// keys: Enter or Space = Presses the button
// a11y: The label stays readable to screen readers while loading, and the button is announced as busy. | Text and background keep at least 4.5:1 contrast in both themes.
// motion: Shrinks to 96% while pressed. The label fades into the spinner without changing the width.
// ---

import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { Pressable } from './pressable';

/** How much a SpringButton stands out. */
export type SpringButtonStyle =
  /** Filled with the accent color. Use one per screen. */
  | 'primary'
  /** Quiet fill, for the second choice. */
  | 'secondary'
  /** No fill, for the least important choice. */
  | 'ghost'
  /** Filled with the danger color, for destructive actions. */
  | 'danger';

/** Height, side padding and text size of each SpringButton size. */
export const SPRING_BUTTON_SIZES = {
  small: { height: 44, padding: 14, fontSize: 14 },
  medium: { height: 50, padding: 20, fontSize: 16 },
  large: { height: 58, padding: 26, fontSize: 17 },
} as const;

export interface SpringButtonProps {
  /** The text. Start it with a verb. */
  label: string;
  /** Called when pressed. Leave it out to disable the button. */
  onPress?: () => void;
  /** How much it stands out. Defaults to primary. */
  variant?: SpringButtonStyle;
  /** Height and text size. Defaults to medium. */
  size?: keyof typeof SPRING_BUTTON_SIZES;
  /** Icon before the label. */
  icon?: NiHiIcon;
  /** Icon after the label. */
  trailingIcon?: NiHiIcon;
  /** Shows a spinner and ignores presses. */
  loading?: boolean;
  /** Whether to fill the available width. */
  expand?: boolean;
}

/**
 * A button that gives way under the finger.
 *
 * ```tsx
 * <SpringButton label="Save changes" loading={saving} onPress={save} />
 * ```
 */
export function SpringButton({
  label,
  onPress,
  variant = 'primary',
  size = 'medium',
  icon: Icon,
  trailingIcon: Trailing,
  loading = false,
  expand = false,
}: SpringButtonProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const metrics = SPRING_BUTTON_SIZES[size];
  const [background, foreground] = {
    primary: [theme.accent, theme.onAccent],
    secondary: [theme.fill, theme.onSurface],
    ghost: ['transparent', theme.onSurface],
    danger: [theme.danger, theme.surface],
  }[variant];
  const glyph = metrics.fontSize + 4;

  const shown = useSharedValue(loading ? 0 : 1);
  useEffect(() => {
    shown.value = still ? (loading ? 0 : 1) : withTiming(loading ? 0 : 1, { duration: 180 });
  }, [loading, still, shown]);
  const content = useAnimatedStyle(() => ({ opacity: shown.value }));

  return (
    <Pressable
      onPress={loading ? undefined : onPress}
      accessibilityLabel={label}
      accessibilityValue={loading ? 'Loading' : undefined}
      accessibilityState={{ busy: loading }}
      radius={metrics.height / 2}
      style={expand ? styles.expand : styles.hug}
    >
      <View
        style={[
          styles.body,
          {
            opacity: onPress == null ? 0.45 : 1,
            minHeight: metrics.height,
            minWidth: metrics.height,
            paddingHorizontal: metrics.padding,
            borderRadius: metrics.height / 2,
            backgroundColor: background,
          },
        ]}
      >
        <Animated.View style={[styles.row, content]}>
          {Icon && <Icon color={foreground} size={glyph} />}
          <Text
            style={[
              styles.label,
              { color: foreground, fontSize: metrics.fontSize, lineHeight: metrics.fontSize * 1.25 },
            ]}
          >
            {label}
          </Text>
          {Trailing && <Trailing color={foreground} size={glyph} />}
        </Animated.View>
        {loading && (
          <View style={styles.spinner} pointerEvents="none">
            <Spinner color={foreground} size={glyph} />
          </View>
        )}
      </View>
    </Pressable>
  );
}

/** A turning arc, like Flutter's CircularProgressIndicator with a round cap. */
function Spinner({ color, size }: { color: string; size: number }) {
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear }), -1);
    return () => cancelAnimation(turn);
  }, [turn]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 360}deg` }] }));
  const stroke = 2.5;
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  return (
    <Animated.View style={[{ width: size, height: size }, spin]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${length * 0.7} ${length}`}
          fill="none"
        />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hug: { alignSelf: 'center' },
  expand: { alignSelf: 'stretch' },
  body: { paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  label: { fontWeight: '500', textAlign: 'center', flexShrink: 1 },
  spinner: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
