// ---nihi
// title: Image Compare
// description: Two pictures on top of each other with a handle that wipes between before and after.
// category: media
// tags: before after, compare, slider, image, photo editor, wipe
// use: Showing the effect of a filter, repair or renovation.
// avoid: The pictures don't show the same thing from the same place.
// keys: Arrow Left or Right = Moves the handle
// a11y: One adjustable control that reads how much of the second picture is visible.
// motion: The handle springs to a tap and swings gently once to show that it moves.
// ---

import { useEffect, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

const UNFOLD =
  'M12 5.83l2.46 2.46c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L12.7 3.7a.996.996 0 0 0-1.41 0L8.12 6.88c-.39.39-.39 1.02 0 1.41.39.39 1.02.39 1.41 0L12 5.83zm0 12.34-2.46-2.46a.996.996 0 0 0-1.41 0c-.39.39-.39 1.02 0 1.41l3.17 3.18c.39.39 1.02.39 1.41 0l3.17-3.17c.39-.39.39-1.02 0-1.41a.996.996 0 0 0-1.41 0L12 18.17z';

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no ring. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

export interface ImageCompareProps {
  /** Visible left of the handle. It should fill its box. */
  before: ReactNode;
  /** Visible right of the handle. It should fill its box. */
  after: ReactNode;
  /** Read by screen readers. Defaults to "Compare before and after". */
  accessibilityLabel?: string;
}

/**
 * Wipes between two pictures of the same size. It fills the space it is
 * given, so give it a size or an aspect ratio.
 *
 * ```tsx
 * <View style={{ aspectRatio: 3 / 2 }}>
 *   <ImageCompare
 *     before={<Image source={before} style={StyleSheet.absoluteFill} />}
 *     after={<Image source={after} style={StyleSheet.absoluteFill} />}
 *   />
 * </View>
 * ```
 */
export function ImageCompare({ before, after, accessibilityLabel = 'Compare before and after' }: ImageCompareProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const at = useSharedValue(0.5);
  const width = useSharedValue(1);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [focused, setFocused] = useState(false);
  // The share shown to screen readers, in steps of a percent.
  const [percent, setPercent] = useState(50);

  // A gentle swing once, to show that the handle moves.
  useEffect(() => {
    if (still) return;
    at.value = withSpring(0.5, { mass: 1, stiffness: 40, damping: 5, velocity: 0.9 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useAnimatedReaction(
    () => Math.round(Math.min(1, Math.max(0, at.value)) * 100),
    (now, before) => {
      if (now !== before) runOnJS(setPercent)(now);
    },
  );

  const go = (target: number) => {
    const to = Math.min(1, Math.max(0, target));
    at.value = still ? to : withSpring(to, theme.smooth);
  };

  const pan = usePanGesture({
    activeOffsetX: [-6, 6],
    failOffsetY: [-12, 12],
    onUpdate: (e) => {
      'worklet';
      at.value = Math.min(1, Math.max(0, at.value + e.changeX / width.value));
    },
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled) runOnJS(go)(e.x / width.value);
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);

  const clip = useAnimatedStyle(() => ({ width: Math.min(1, Math.max(0, at.value)) * width.value }));
  const handle = useAnimatedStyle(() => ({
    transform: [{ translateX: Math.min(1, Math.max(0, at.value)) * width.value - 22 }],
  }));

  const text = (t: number) => `${Math.round((1 - Math.min(1, Math.max(0, t))) * 100)}% after`;
  const t = percent / 100;

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible
        focusable
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: text(t) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => go(e.nativeEvent.actionName === 'increment' ? at.value - 0.1 : at.value + 0.1)}
        onKeyDown={(e) => {
          const key = e.nativeEvent.key;
          const by = key === 'ArrowRight' ? 0.1 : key === 'ArrowLeft' ? -0.1 : 0;
          if (by === 0) return;
          e.preventDefault?.();
          go(at.value + by);
        }}
        onFocus={(e) => setFocused(keyboardFocus(e))}
        onBlur={() => setFocused(false)}
        onLayout={(e) => {
          const { width: w, height: h } = e.nativeEvent.layout;
          width.value = Math.max(1, w);
          setSize({ width: w, height: h });
        }}
        style={[styles.fill, { borderRadius: theme.radiusMedium }]}
      >
        <View style={StyleSheet.absoluteFill}>{after}</View>
        <Animated.View style={[styles.clip, clip]}>
          <View style={{ width: size.width, height: size.height }}>{before}</View>
        </Animated.View>
        <Animated.View style={[styles.handle, handle]} pointerEvents="none">
          <View style={styles.line} />
          <View
            style={[
              styles.knob,
              { boxShadow: `0px 0px 10px ${theme.shadow}` },
              focused && { borderWidth: 3, borderColor: '#14171A' },
            ]}
          >
            <View style={styles.turned}>
              <Svg width={24} height={24} viewBox="0 0 24 24">
                <Path fill="#14171A" d={UNFOLD} />
              </Svg>
            </View>
          </View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, alignSelf: 'stretch', overflow: 'hidden' },
  clip: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
  handle: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: { position: 'absolute', top: 0, bottom: 0, width: 3, backgroundColor: '#FFFFFF' },
  knob: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  turned: { transform: [{ rotate: '90deg' }] },
});
