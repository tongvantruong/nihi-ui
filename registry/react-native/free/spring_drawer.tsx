// ---nihi
// title: Spring Drawer
// description: A side menu that pushes the page aside, tilting and rounding it, and follows a swipe both ways.
// category: navigation
// tags: drawer, side menu, hamburger, navigation, sidebar, swipe
// use: Account, settings and rarely used destinations.
// avoid: These are the main screens of the app. Use Spring Nav Bar.
// keys: Escape = Closes the drawer
// a11y: The page behind the open drawer is hidden from screen readers, except for a button that closes it.
// motion: Follows the finger and continues with the speed of the swipe.
// ---

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { I18nManager, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

/** Mixes two #RRGGBB colors: t = 0 gives a, t = 1 gives b. */
function mix(a: string, b: string, t: number): string {
  if (!a.startsWith('#') || !b.startsWith('#')) return a;
  const x = parseInt(a.slice(1, 7), 16);
  const y = parseInt(b.slice(1, 7), 16);
  const channel = (shift: number) => Math.round(((x >> shift) & 255) * (1 - t) + ((y >> shift) & 255) * t);
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

export interface SpringDrawerProps {
  /** Whether the menu is open. */
  open: boolean;
  /** Called when a drag, a tap on the page or Escape asks to open or close the menu. */
  onOpenChange: (open: boolean) => void;
  /** The menu. */
  drawer: ReactNode;
  /** The page. */
  children: ReactNode;
  /** Width of the menu. It never takes more than 80% of the page. Defaults to 280. */
  width?: number;
  /** Color behind the menu. Defaults to a tint of the theme's surface. */
  background?: string;
}

/**
 * A page with a menu beside it. It fills its parent and is controlled:
 * update `open` when `onOpenChange` is called.
 *
 * ```tsx
 * <SpringDrawer open={menuOpen} onOpenChange={setMenuOpen} drawer={<AccountMenu />}>
 *   <SpringIconButton icon={Menu} accessibilityLabel="Menu" onPress={() => setMenuOpen(!menuOpen)} />
 * </SpringDrawer>
 * ```
 */
export function SpringDrawer({ open, onOpenChange, drawer, children, width = 280, background }: SpringDrawerProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const sign = I18nManager.isRTL ? -1 : 1;
  const at = useSharedValue(open ? 1 : 0);
  const start = useSharedValue(0);
  const [page, setPage] = useState(0);
  const menu = Math.min(Math.max(width, 1), page * 0.8 + 1);
  const span = useSharedValue(menu);
  useEffect(() => {
    span.value = menu;
  }, [menu, span]);
  const latest = useRef(open);
  latest.current = open;

  const follow = (to: boolean, velocity = 0) => {
    at.value = still ? (to ? 1 : 0) : withSpring(to ? 1 : 0, { ...theme.smooth, velocity });
  };

  useEffect(() => {
    follow(open);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const end = (next: boolean, velocity: number) => {
    follow(next, velocity);
    if (next !== latest.current) onOpenChange(next);
    // A parent that keeps the old value gets its drawer back.
    requestAnimationFrame(() => {
      if (latest.current !== next) follow(latest.current);
    });
  };

  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-12, 12],
    onActivate: () => {
      'worklet';
      start.value = at.value;
    },
    onUpdate: (event) => {
      'worklet';
      at.value = Math.min(Math.max(start.value + (sign * event.translationX) / span.value, 0), 1);
    },
    onDeactivate: (event) => {
      'worklet';
      const velocity = Math.min(Math.max((sign * event.velocityX) / span.value, -8), 8);
      const next = Math.abs(velocity) > 1.2 ? velocity > 0 : at.value > 0.5;
      runOnJS(end)(next, velocity);
    },
  });

  const tilt = useAnimatedStyle(() => {
    const t = Math.min(Math.max(at.value, 0), 1.15);
    return {
      borderRadius: theme.radiusLarge * t,
      boxShadow: t > 0 ? `0px 0px ${40 * t}px ${theme.shadow}` : 'none',
      transform: [
        { perspective: 1250 },
        { translateX: sign * span.value * t },
        { rotateY: `${-0.16 * t * sign}rad` },
        { scale: 1 - 0.12 * t },
      ],
    };
  });

  // Rounds the page's corners as it opens, matching the shadow.
  const corners = useAnimatedStyle(() => ({
    borderRadius: theme.radiusLarge * Math.min(Math.max(at.value, 0), 1.15),
  }));

  return (
    <View
      style={[styles.fill, { backgroundColor: background ?? mix(theme.surface, theme.onSurface, 0.07) }]}
      onLayout={(event) => setPage(event.nativeEvent.layout.width)}
      onKeyDown={(event) => {
        if (open && event.nativeEvent.key === 'Escape') onOpenChange(false);
      }}
    >
      <View
        style={[styles.menu, { width: menu }]}
        pointerEvents={open ? 'auto' : 'none'}
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        aria-hidden={!open}
      >
        {drawer}
      </View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[StyleSheet.absoluteFill, tilt]}>
          <Animated.View style={[styles.fill, styles.clip, corners]}>
            <View
              style={styles.fill}
              accessibilityElementsHidden={open}
              importantForAccessibility={open ? 'no-hide-descendants' : 'auto'}
              aria-hidden={open}
            >
              {children}
            </View>
            {open && (
              <Pressable
                style={StyleSheet.absoluteFill}
                accessibilityRole="button"
                accessibilityLabel="Close menu"
                onPress={() => onOpenChange(false)}
              />
            )}
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  clip: { overflow: 'hidden' },
  menu: { position: 'absolute', top: 0, bottom: 0, start: 0 },
});
