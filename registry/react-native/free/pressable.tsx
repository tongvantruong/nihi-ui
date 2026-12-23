// ---nihi
// title: Pressable
// description: Makes anything tappable with a spring press, a focus ring, keyboard activation, haptics and correct button semantics.
// category: foundation
// tags: button, tap, press, gesture, focus, accessibility, haptics
// use: A card, tile or custom shape should act as a button.
// avoid: You need an ordinary button. Spring Button already has sizes, styles and a loading state.
// keys: Enter or Space = Activates it | Tab = Moves focus to it
// a11y: Announced as a button, or as the role you pass, with its label and state.
// motion: Shrinks to 96% while pressed and springs back. Reduced motion removes the shrink.
// ---

import { useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable as NativePressable,
  type AccessibilityRole,
  type AccessibilityState,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

const AnimatedPressable = Animated.createAnimatedComponent(NativePressable);

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no ring. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

export interface PressableProps {
  /** Called on tap, Enter or Space. Leave it out to disable the area. */
  onPress?: () => void;
  /** Called after a long press. */
  onLongPress?: () => void;
  /** Read by screen readers instead of the text inside. */
  accessibilityLabel?: string;
  /** Extra state read after the label, such as "3 of 5". */
  accessibilityValue?: string;
  /** Defaults to "button". Use "switch", "checkbox", "radio" or "tab" for those controls. */
  accessibilityRole?: AccessibilityRole;
  /** Selected, checked or expanded state for screen readers. */
  accessibilityState?: Omit<AccessibilityState, 'disabled'>;
  /** Size while pressed, where 1 means no change. */
  scale?: number;
  /** Whether a tap gives a light haptic tick. Off by default. */
  haptics?: boolean;
  /** Corner radius of the focus ring. Defaults to the theme's radiusMedium. */
  radius?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * A tappable area that gives way under the finger. It draws nothing itself
 * except a focus ring, so the children decide the look. Keep it at least 44 by
 * 44 points.
 *
 * ```tsx
 * <Pressable accessibilityLabel="Open invoice" onPress={openInvoice}>
 *   <InvoiceCard />
 * </Pressable>
 * ```
 */
export function Pressable({
  onPress,
  onLongPress,
  accessibilityLabel,
  accessibilityValue,
  accessibilityRole = 'button',
  accessibilityState,
  scale = 0.96,
  haptics = false,
  radius,
  style,
  children,
}: PressableProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const pressed = useSharedValue(1);
  const [focused, setFocused] = useState(false);
  const enabled = onPress != null;

  const press = (down: boolean) => {
    if (still) return;
    pressed.value = withSpring(down ? scale : 1, down ? theme.snappy : theme.bouncy);
  };
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: pressed.value }] }));

  return (
    <AnimatedPressable
      onPress={() => {
        if (haptics && theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
        onPress?.();
      }}
      onLongPress={onLongPress}
      disabled={!enabled}
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      onFocus={(event) => setFocused(keyboardFocus(event))}
      onBlur={() => setFocused(false)}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={accessibilityValue ? { text: accessibilityValue } : undefined}
      accessibilityState={{ ...accessibilityState, disabled: !enabled }}
      style={[
        style,
        animated,
        {
          borderRadius: radius ?? theme.radiusMedium,
          outlineWidth: focused ? 2 : 0,
          outlineColor: theme.onSurface,
          outlineOffset: 2,
          outlineStyle: 'solid',
        },
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}
