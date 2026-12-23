// ---nihi
// title: Spring Tooltip
// description: A small label with an arrow that pops up on tap, hover or focus and points at its target.
// category: overlays
// tags: tooltip, hint, help, info, hover, popover
// use: A short explanation of an icon or a term.
// avoid: The text is needed to finish the task. Show it on the screen. | It contains links or buttons. Use Anchored Popup.
// keys: Tab = Shows it when the target gets focus | Escape = Hides it
// a11y: The text is attached to the target as a hint, so screen readers read it without opening anything.
// motion: Pops out of the arrow and leaves faster than it came.
// ---

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

/** Space under the bubble for its arrow. */
const ARROW = 8;

export interface SpringTooltipProps {
  /** The explanation. */
  message: string;
  /** The target. It gets a tap area of at least 44 by 44. */
  children: ReactNode;
  /** Whether to open below the target instead of above it. */
  below?: boolean;
  /** How long it stays after a tap, in milliseconds. */
  duration?: number;
}

/**
 * Explains its children in a few words. It opens on tap, on hover and on
 * keyboard focus. Give its parent room above (or below) the target, because
 * the bubble is drawn outside the target's box.
 *
 * ```tsx
 * <SpringTooltip message="Includes taxes and delivery">
 *   <InfoIcon />
 * </SpringTooltip>
 * ```
 */
export function SpringTooltip({ message, children, below = false, duration = 3000 }: SpringTooltipProps) {
  const theme = useNiHiTheme();
  const [shown, setShown] = useState(false);
  // Stays true through the exit, so the bubble can leave before unmounting.
  const [mounted, setMounted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t = useSpring(shown ? 1 : 0, { from: 0, spring: shown ? theme.bouncy : theme.snappy });

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => clear, []);

  const show = (stay = false) => {
    clear();
    setMounted(true);
    setShown(true);
    if (!stay) timer.current = setTimeout(hide, duration);
  };
  function hide() {
    clear();
    setShown(false);
    // Leaves the tree once the exit has finished.
    timer.current = setTimeout(() => setMounted(false), 260);
  }

  const bubble = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, t.value));
    return { opacity: k, transform: [{ scale: 0.6 + 0.4 * t.value }] };
  });

  return (
    <View
      style={styles.anchor}
      accessible
      accessibilityHint={message}
      onKeyDown={(event) => {
        if (event.nativeEvent.key === 'Escape') hide();
      }}
    >
      <Pressable
        onPress={() => show()}
        onHoverIn={() => show(true)}
        onHoverOut={hide}
        onFocus={(event) => {
          if (keyboardFocus(event)) show(true);
        }}
        onBlur={hide}
        accessible={false}
        style={styles.target}
      >
        {children}
      </Pressable>
      {mounted && (
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={[styles.follower, below ? { top: '100%' } : { bottom: '100%' }]}
        >
          <Animated.View style={[{ transformOrigin: below ? 'top' : 'bottom' }, bubble]}>
            {below && <Arrow color={theme.onSurface} below />}
            <View style={[styles.box, { backgroundColor: theme.onSurface }]}>
              <Text style={[styles.text, { color: theme.surface }]}>{message}</Text>
            </View>
            {!below && <Arrow color={theme.onSurface} below={false} />}
          </Animated.View>
        </View>
      )}
    </View>
  );
}

/** The arrow: 14 wide, its tip 1 point short of the edge, as in the Flutter painter. */
function Arrow({ color, below }: { color: string; below: boolean }) {
  const d = below ? 'M0 8 L7 1 L14 8 Z' : 'M0 0 L7 7 L14 0 Z';
  return (
    <Svg width={14} height={ARROW} style={styles.arrow}>
      <Path d={d} fill={color} />
    </Svg>
  );
}

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no tooltip twice. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

const styles = StyleSheet.create({
  anchor: { position: 'relative', zIndex: 10 },
  target: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  // Wide enough for the 240 point bubble on either side of a small target.
  follower: { position: 'absolute', left: -260, right: -260, alignItems: 'center' },
  box: { maxWidth: 240, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 },
  text: { fontSize: 14, lineHeight: 14 * 1.35 },
  arrow: { alignSelf: 'center' },
});
