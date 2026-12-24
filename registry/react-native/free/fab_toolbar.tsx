// ---nihi
// title: FAB Toolbar
// description: A floating action button that stretches sideways into a toolbar of actions, and folds back into a button.
// category: buttons
// tags: fab, floating action button, toolbar, actions, expand, morph, speed dial
// use: Three to five related actions on a photo, map or document that should stay out of the way until needed.
// avoid: One action is enough. Use a plain floating button.
// keys: Enter or Space = Opens or closes | Escape = Closes
// a11y: The button reads "Open actions" or "Close actions" with its expanded state. Every action is a button with its label.
// motion: The width springs out with a little overshoot while the plus turns into a cross and the actions pop in one after another. Reduced motion switches at once.
// ---

import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { contentOn, useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { NiHiGlass } from './glass';
import { Pressable } from './pressable';

const AddIcon: NiHiIcon = ({ color, size }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M18 13h-5v5c0 .55-.45 1-1 1s-1-.45-1-1v-5H6c-.55 0-1-.45-1-1s.45-1 1-1h5V6c0-.55.45-1 1-1s1 .45 1 1v5h5c.55 0 1 .45 1 1s-.45 1-1 1z"
    />
  </Svg>
);

/** One action in a FabToolbar. */
export interface FabAction {
  /** The icon shown. */
  icon: NiHiIcon;
  /** Shown under the icon and read by screen readers. */
  label: string;
  /** Called when the action is tapped. The toolbar closes afterwards. */
  onPress: () => void;
}

export interface FabToolbarProps {
  /** The actions, from start to end. */
  actions: FabAction[];
  /** The button's icon. It turns 45 degrees when open, so a plus becomes a cross. */
  icon?: NiHiIcon;
  /** Read by screen readers while closed. */
  openLabel?: string;
  /** Read by screen readers while open. */
  closeLabel?: string;
  /** Called when the toolbar opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Fill color, as #RRGGBB. Defaults to the theme's accent. */
  color?: string;
  /** Height of the toolbar and diameter of the closed button. */
  size?: number;
  /** Widest the toolbar gets when the parent allows more. */
  maxWidth?: number;
}

/**
 * A floating button that opens into a row of actions.
 *
 * It stretches toward the start from its end edge and fills the width its
 * parent gives it, up to maxWidth. Place it where a floating action button
 * would go.
 *
 * ```tsx
 * <FabToolbar
 *   actions={[
 *     { icon: ShareIcon, label: 'Share', onPress: share },
 *     { icon: BookmarkIcon, label: 'Save', onPress: save },
 *   ]}
 * />
 * ```
 */
export function FabToolbar({
  actions,
  icon: Icon = AddIcon,
  openLabel = 'Open actions',
  closeLabel = 'Close actions',
  onOpenChange,
  color,
  size = 56,
  maxWidth = 360,
}: FabToolbarProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState(0);
  const t = useSharedValue(0);
  const fill = color ?? theme.accent;
  const on = color == null ? theme.onAccent : contentOn(color);
  const full = Math.max(size, Math.min(box, maxWidth));
  const count = actions.length;

  const set = (next: boolean) => {
    if (next === open) return;
    setOpen(next);
    t.value = still ? (next ? 1 : 0) : withSpring(next ? 1 : 0, next ? theme.bouncy : theme.snappy);
    if (theme.haptics && Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onOpenChange?.(next);
  };

  const shell = useAnimatedStyle(() => ({
    width: Math.min(box || full, Math.max(size * 0.92, size + (full - size) * t.value)),
  }));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${45 * t.value}deg` }] }));

  return (
    <View
      style={styles.slot}
      onLayout={(event) => setBox(event.nativeEvent.layout.width)}
      onKeyDown={(event) => {
        if (event.nativeEvent.key === 'Escape') set(false);
      }}
    >
      <Animated.View
        style={[
          styles.shell,
          {
            height: size,
            borderRadius: size / 2,
            backgroundColor: theme.glass ? 'transparent' : fill,
            shadowColor: theme.shadow,
            // A shadow shows through glass, so it is lighter there.
            shadowOpacity: theme.glass ? 0.4 : 1,
          },
          shell,
        ]}
      >
        {theme.glass && (
          <NiHiGlass
            style={[StyleSheet.absoluteFill, { borderRadius: size / 2 }]}
            tint={/^#[0-9a-f]{6}$/i.test(fill) ? `${fill}B8` : fill}
          />
        )}
        <View style={[styles.row, { width: full, height: size }]}>
          <View style={styles.gap} />
          {actions.map((action, i) => (
            <Cell
              key={action.label}
              action={action}
              t={t}
              // Each action starts a little after the one before it, from the button outwards.
              delay={(count - 1 - i) * 0.08}
              open={open}
              color={on}
              onPress={() => {
                set(false);
                action.onPress();
              }}
            />
          ))}
          <Pressable
            onPress={() => set(!open)}
            accessibilityLabel={open ? closeLabel : openLabel}
            accessibilityState={{ expanded: open }}
            radius={size / 2}
            scale={0.9}
          >
            <View style={[styles.center, { width: size, height: size }]}>
              <Animated.View style={turn}>
                <Icon color={on} size={26} />
              </Animated.View>
            </View>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}

/** One action, popping in after its delay. */
function Cell({
  action,
  t,
  delay,
  open,
  color,
  onPress,
}: {
  action: FabAction;
  t: SharedValue<number>;
  delay: number;
  open: boolean;
  color: string;
  onPress: () => void;
}) {
  const Icon = action.icon;
  const pop = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (t.value - delay) / 0.7));
    return { opacity: k, transform: [{ scale: 0.5 + 0.5 * k }] };
  });
  return (
    <Animated.View
      style={[styles.cell, pop]}
      pointerEvents={open ? 'auto' : 'none'}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!open}
    >
      <Pressable onPress={onPress} accessibilityLabel={action.label} radius={22} scale={0.88}>
        <View style={styles.action}>
          <Icon color={color} size={22} />
          <Text numberOfLines={1} style={[styles.label, { color }]}>
            {action.label}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slot: { alignSelf: 'stretch', alignItems: 'flex-end' },
  shell: {
    overflow: 'hidden',
    alignItems: 'flex-end',
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  gap: { width: 8 },
  cell: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  action: { height: 48, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontSize: 11, lineHeight: 13, fontWeight: '600' },
});
