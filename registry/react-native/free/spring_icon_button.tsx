// ---nihi
// title: Icon Button
// description: A round icon button that can switch between two icons with a small spring turn.
// category: buttons
// tags: icon button, toggle, bookmark, mute, favorite, toolbar
// use: A well-known action in a toolbar or on a card, such as bookmark or mute.
// avoid: The icon alone does not explain the action. Use Spring Button with a label.
// keys: Enter or Space = Presses the button
// a11y: The label is required, because an icon says nothing to a screen reader.
// motion: The new icon turns and grows into place while the old one leaves.
// ---

import { StyleSheet } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

export interface SpringIconButtonProps {
  /** The icon, or the icon while not selected. */
  icon: NiHiIcon;
  /** The icon while selected. Defaults to icon. */
  selectedIcon?: NiHiIcon;
  /** Whether a toggle is on. Leave it out for a plain button. */
  selected?: boolean;
  /** What the button does, read by screen readers. */
  accessibilityLabel: string;
  /** Called when pressed. Leave it out to disable the button. */
  onPress?: () => void;
  /** Whether to draw a quiet circle behind the icon. Defaults to true. */
  filled?: boolean;
  /** Diameter. Keep it at 44 or more. Defaults to 48. */
  size?: number;
}

/**
 * A 48 point round button with one icon, or two when it is a toggle.
 *
 * ```tsx
 * <SpringIconButton
 *   icon={BookmarkOutline}
 *   selectedIcon={Bookmark}
 *   selected={saved}
 *   accessibilityLabel="Save article"
 *   onPress={() => setSaved(!saved)}
 * />
 * ```
 */
export function SpringIconButton({
  icon,
  selectedIcon,
  selected,
  accessibilityLabel,
  onPress,
  filled = true,
  size = 48,
}: SpringIconButtonProps) {
  const theme = useNiHiTheme();
  const t = useSpring(selected ? 1 : 0, { spring: theme.bouncy });
  const idle = filled ? theme.fill : 'transparent';

  const circle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(Math.min(Math.max(t.value, 0), 1), [0, 1], [idle, theme.accent]),
  }));
  const glyph = size * 0.48;

  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={selected == null ? 'button' : 'togglebutton'}
      accessibilityState={selected == null ? undefined : { checked: selected }}
      radius={size / 2}
      scale={0.88}
      haptics={selected != null}
    >
      <Animated.View
        style={[
          styles.circle,
          { width: size, height: size, borderRadius: size / 2, opacity: onPress ? 1 : 0.4 },
          circle,
        ]}
      >
        {selectedIcon == null ? (
          <Glyph icon={icon} t={t} size={glyph} role="only" />
        ) : (
          <>
            <Glyph icon={icon} t={t} size={glyph} role="leaving" />
            <Glyph icon={selectedIcon} t={t} size={glyph} role="arriving" />
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}

/**
 * One icon, faded, turned and scaled from the spring value. The color blends
 * from onSurface to onAccent, drawn as two copies so the icon itself needs
 * only a plain color.
 */
function Glyph({
  icon: Icon,
  t,
  size,
  role,
}: {
  icon: NiHiIcon;
  t: SharedValue<number>;
  size: number;
  /** The single icon of a plain button, or the one leaving or arriving as it turns on. */
  role: 'only' | 'leaving' | 'arriving';
}) {
  const theme = useNiHiTheme();
  const place = useAnimatedStyle(() => {
    const v = t.value;
    const s = role === 'only' ? 1 : role === 'leaving' ? 1 - v : v;
    const turn = role === 'only' ? 0 : role === 'leaving' ? v * 1.2 : (v - 1) * 1.2;
    return {
      opacity: Math.min(Math.max(s, 0), 1),
      transform: [{ rotate: `${turn}rad` }, { scale: 0.4 + 0.6 * s }],
    };
  });
  const onTop = useAnimatedStyle(() => ({ opacity: Math.min(Math.max(t.value, 0), 1) }));
  return (
    <Animated.View style={[styles.glyph, place]}>
      <Icon color={theme.onSurface} size={size} />
      <Animated.View style={[styles.glyph, onTop]}>
        <Icon color={theme.onAccent} size={size} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  glyph: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
