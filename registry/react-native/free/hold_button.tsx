// ---nihi
// title: Hold Button
// description: A button for risky actions that fills while you hold it and springs back if you let go early.
// category: buttons
// tags: button, hold, long press, confirm, delete, destructive, haptics
// use: Actions that can't be undone, such as deleting an account.
// avoid: The action is harmless or can be undone. Use Spring Button with an undo message.
// keys: Hold Enter or Space = Fills the button
// a11y: Screen readers get a normal button, because holding is hard with them.
// motion: Fills at a steady speed and springs back when released early.
// ---

import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  I18nManager,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type KeyDownEvent,
  type KeyUpEvent,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no ring. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

/** Mixes two #RRGGBB colors, like Color.lerp. */
function mix(a: string, b: string, t: number): string {
  const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [x, y] = [parse(a), parse(b)];
  if ([...x, ...y].some(Number.isNaN)) return a;
  return `#${x
    .map((c, i) =>
      Math.round(c + (y[i]! - c) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

export interface HoldButtonProps {
  /** The text. Say that it needs holding. */
  label: string;
  /** Called once the button has been held for `duration`. Leave it out to disable the button. */
  onConfirm?: () => void;
  /** Shown for a moment after confirming. Defaults to `label`. */
  doneLabel?: string;
  /** How long it has to be held, in milliseconds. */
  duration?: number;
  /** Fill color. Defaults to the theme's accent. */
  color?: string;
  /** Text color on the fill. Defaults to the theme's onAccent. */
  onColor?: string;
}

/**
 * A button that must be held before it acts.
 *
 * Holding Space or Enter works too. Screen readers can't hold, so for them
 * it is a normal button: offer an undo if the action can't be reversed.
 *
 * ```tsx
 * <HoldButton label="Hold to delete" doneLabel="Deleted" onConfirm={deleteProject} />
 * ```
 */
export function HoldButton({ label, onConfirm, doneLabel, duration = 1100, color, onColor }: HoldButtonProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const enabled = onConfirm != null;
  const rtl = I18nManager.isRTL;
  /** Fill amount from 0 to 1. */
  const fill = useSharedValue(0);
  const press = useSharedValue(0);
  const holding = useRef(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef(false);
  const [focused, setFocused] = useState(false);
  const [width, setWidth] = useState(0);
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reset.current), []);

  const spring = (value: typeof fill, to: number, physics: typeof theme.smooth) => {
    value.value = still ? to : withSpring(to, physics);
  };

  const stop = () => {
    if (!holding.current) return;
    holding.current = false;
    spring(press, 0, theme.bouncy);
    if (!doneRef.current) {
      cancelAnimation(fill);
      spring(fill, 0, theme.smooth);
    }
  };

  const confirm = () => {
    if (!enabled || doneRef.current) return;
    if (theme.haptics && Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    doneRef.current = true;
    setDone(true);
    cancelAnimation(fill);
    fill.value = 1;
    stop();
    onConfirm?.();
    AccessibilityInfo.announceForAccessibility(doneLabel ?? label);
    reset.current = setTimeout(() => {
      doneRef.current = false;
      setDone(false);
      spring(fill, 0, theme.smooth);
    }, 1400);
  };

  const filled = () => {
    if (holding.current && !doneRef.current) confirm();
  };

  const start = () => {
    if (!enabled || doneRef.current || holding.current) return;
    holding.current = true;
    spring(press, 1, theme.snappy);
    // Constant speed. It runs under reduced motion too, because the fill
    // shows how much longer to hold.
    const from = Math.min(1, Math.max(0, fill.value));
    fill.value = from;
    fill.value = withTiming(1, { duration: (1 - from) * duration, easing: Easing.linear }, (finished) => {
      if (finished) runOnJS(filled)();
    });
  };

  const isActivation = (key: string) => key === ' ' || key === 'Enter';
  const onKeyDown = (event: KeyDownEvent) => {
    if (isActivation(event.nativeEvent.key)) start();
  };
  const onKeyUp = (event: KeyUpEvent) => {
    if (isActivation(event.nativeEvent.key)) stop();
  };

  const text = done ? (doneLabel ?? label) : label;
  const scale = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.04 * press.value }] }));
  const clip = useAnimatedStyle(() => ({ width: width * Math.min(1, Math.max(0, fill.value)) }));

  const face = (background: string, foreground: string) => (
    <View style={[styles.face, { backgroundColor: background }]}>
      <Text style={[styles.label, { color: foreground }]}>{text}</Text>
    </View>
  );

  return (
    <Pressable
      disabled={!enabled}
      onPressIn={start}
      onPressOut={stop}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onFocus={(event) => setFocused(keyboardFocus(event))}
      onBlur={() => {
        stop();
        setFocused(false);
      }}
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityState={{ disabled: !enabled }}
      accessibilityLiveRegion={done ? 'polite' : 'none'}
      accessibilityActions={enabled ? [{ name: 'activate' }] : undefined}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'activate') confirm();
      }}
      style={styles.hug}
    >
      <Animated.View
        style={[
          styles.stadium,
          { opacity: enabled ? 1 : 0.4 },
          focused && { outlineWidth: 2, outlineColor: theme.onSurface, outlineOffset: 3, outlineStyle: 'solid' },
          scale,
        ]}
      >
        <View style={styles.clipShape} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {face(mix(theme.surface, theme.track, 0.22), theme.onSurface)}
          <Animated.View style={[styles.fill, rtl ? styles.fromRight : styles.fromLeft, clip]}>
            <View style={[styles.fillFace, { width }, rtl ? styles.fromRight : styles.fromLeft]}>
              {face(color ?? theme.accent, onColor ?? theme.onAccent)}
            </View>
          </Animated.View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hug: { alignSelf: 'center' },
  stadium: { borderRadius: 999 },
  clipShape: { borderRadius: 999, overflow: 'hidden' },
  face: {
    minHeight: 52,
    minWidth: 64,
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 16, lineHeight: 20, fontWeight: '500', textAlign: 'center' },
  fill: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
  fillFace: { position: 'absolute', top: 0, bottom: 0 },
  fromLeft: { left: 0 },
  fromRight: { right: 0 },
});
