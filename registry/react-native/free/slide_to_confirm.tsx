// ---nihi
// title: Slide to Confirm
// description: A handle that must be dragged across its track, for actions that should never happen by accident.
// category: buttons
// tags: slide, swipe, confirm, unlock, payment, order, drag
// use: Placing an order, ending a trip or sending money.
// avoid: The action can be undone. Use Spring Button and offer an undo.
// keys: Enter or Space = Confirms
// a11y: Screen readers and keyboards confirm with a normal press, so no dragging is needed.
// motion: The handle follows the finger, springs back when released early and becomes a check mark at the end.
// ---

import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, I18nManager, Platform, StyleSheet, View, type KeyDownEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolateColor,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

const HEIGHT = 60;
const KNOB = HEIGHT - 10;
const ARROW =
  'M5 13h11.17l-4.88 4.88c-.39.39-.39 1.03 0 1.42.39.39 1.02.39 1.41 0l6.59-6.59a.996.996 0 0 0 0-1.41l-6.58-6.6a.996.996 0 1 0-1.41 1.41L16.17 11H5c-.55 0-1 .45-1 1s.45 1 1 1z';
const CHECK =
  'M9 16.17 5.53 12.7a.996.996 0 1 0-1.41 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71a.996.996 0 1 0-1.41-1.41L9 16.17z';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no ring. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

export interface SlideToConfirmProps {
  /** The instruction in the track. */
  label: string;
  /** Whether it is confirmed. Set it back to false to start over. */
  confirmed: boolean;
  /** Called once the handle reaches the end. */
  onConfirm: () => void;
  /** Replaces `label` after confirming. */
  confirmedLabel?: string;
}

/**
 * A track with a handle that confirms when it reaches the other side. It is
 * as wide as its parent, up to 420 points.
 *
 * ```tsx
 * <SlideToConfirm label="Slide to pay" confirmed={paid} onConfirm={() => setPaid(true)} />
 * ```
 */
export function SlideToConfirm({ label, confirmed, onConfirm, confirmedLabel = 'Confirmed' }: SlideToConfirmProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const rtl = I18nManager.isRTL;
  const at = useSharedValue(confirmed ? 1 : 0);
  const start = useSharedValue(0);
  const [width, setWidth] = useState(0);
  const [focused, setFocused] = useState(false);
  const travel = Math.max(1, width - HEIGHT);
  const latest = useRef(confirmed);
  latest.current = confirmed;

  const settle = (velocity = 0) => {
    const to = latest.current ? 1 : 0;
    at.value = still ? to : withSpring(to, { ...theme.bouncy, velocity });
  };

  useEffect(() => {
    settle();
    if (confirmed) AccessibilityInfo.announceForAccessibility(confirmedLabel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmed]);

  const confirm = () => {
    if (latest.current) return;
    if (theme.haptics && Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onConfirm();
  };

  const end = (velocity: number) => {
    if (at.value > 0.92 || (at.value > 0.5 && velocity > 3)) confirm();
    // After the parent has had a frame to accept it.
    requestAnimationFrame(() => settle(Math.min(8, Math.max(-8, velocity))));
  };

  const pan = usePanGesture({
    enabled: !confirmed,
    activeOffsetX: [-4, 4],
    onActivate: () => {
      'worklet';
      start.value = at.value;
    },
    onUpdate: (event) => {
      'worklet';
      const dx = rtl ? -event.translationX : event.translationX;
      at.value = Math.min(1, Math.max(0, start.value + dx / travel));
    },
    onDeactivate: (event) => {
      'worklet';
      runOnJS(end)((rtl ? -event.velocityX : event.velocityX) / travel);
    },
  });

  const fill = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, at.value));
    return {
      width: HEIGHT + travel * t,
      opacity: t,
    };
  });
  const instruction = useAnimatedStyle(() => ({
    opacity: confirmed ? 1 : Math.min(1, Math.max(0, 1 - Math.min(1, Math.max(0, at.value)) * 2)),
  }));
  const knob = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, at.value));
    return {
      transform: [{ translateX: (rtl ? -1 : 1) * travel * Math.min(1.03, Math.max(-0.05, at.value)) }],
      backgroundColor: interpolateColor(t, [0, 1], [theme.accent, theme.onAccent]),
    };
  });
  const glyph = useAnimatedProps(() => ({
    fill: interpolateColor(Math.min(1, Math.max(0, at.value)), [0, 1], [theme.onAccent, theme.accent]),
  }));

  const onKeyDown = (event: KeyDownEvent) => {
    const key = event.nativeEvent.key;
    if (key === ' ' || key === 'Enter') confirm();
  };

  const text = confirmed ? confirmedLabel : label;
  return (
    <View
      accessible
      focusable={!confirmed}
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityState={{ disabled: confirmed }}
      accessibilityLiveRegion={confirmed ? 'polite' : 'none'}
      accessibilityActions={confirmed ? undefined : [{ name: 'activate' }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'activate') confirm();
      }}
      onKeyDown={onKeyDown}
      onFocus={(event) => setFocused(keyboardFocus(event))}
      onBlur={() => setFocused(false)}
      onLayout={(e) => setWidth(Math.min(e.nativeEvent.layout.width, 420))}
      style={styles.host}
    >
      <GestureDetector gesture={pan}>
        <View
          style={[
            styles.track,
            { backgroundColor: theme.fill },
            focused && { outlineWidth: 2, outlineColor: theme.onSurface, outlineStyle: 'solid' },
          ]}
        >
          <Animated.View
            style={[styles.fill, { backgroundColor: theme.accent }, rtl ? styles.right : styles.left, fill]}
          />
          <View style={styles.middle} pointerEvents="none">
            <Animated.Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.label, { color: confirmed ? theme.onAccent : theme.muted }, instruction]}
            >
              {text}
            </Animated.Text>
          </View>
          <Animated.View style={[styles.knob, rtl ? styles.end : styles.start, knob]}>
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <AnimatedPath d={confirmed ? CHECK : ARROW} animatedProps={glyph} />
            </Svg>
          </Animated.View>
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { alignSelf: 'stretch', alignItems: 'center', maxWidth: 420, width: '100%' },
  track: { height: HEIGHT, borderRadius: HEIGHT / 2, alignSelf: 'center', maxWidth: 420, width: '100%' },
  fill: { position: 'absolute', top: 0, bottom: 0, borderRadius: HEIGHT / 2 },
  middle: {
    ...StyleSheet.absoluteFill,
    left: HEIGHT,
    right: HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 16, lineHeight: 20, fontWeight: '500' },
  knob: {
    position: 'absolute',
    top: 5,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  left: { left: 0 },
  right: { right: 0 },
  start: { left: 5 },
  end: { right: 5 },
});
