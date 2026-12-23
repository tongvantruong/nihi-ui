// ---nihi
// title: Async Button
// description: Runs a task and shows it in place, shrinking to a spinner and then a check mark, or a shake when it fails.
// category: buttons
// tags: button, loading, success, error, progress, submit, async, payment
// use: Sending a form or payment, where people wait for the result.
// avoid: The task takes more than a few seconds. Show a Progress Bar.
// keys: Enter or Space = Starts the task
// a11y: Each state is announced.
// motion: The capsule springs into a circle while it works and back when it is done. A failure shakes it.
// ---

import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

type Phase = 'idle' | 'busy' | 'done' | 'failed';

export interface AsyncButtonProps {
  /** Text before the task starts. */
  label: string;
  /** The task. The button fails when the returned promise rejects. Leave it out to disable the button. */
  onPress?: () => Promise<void>;
  /** Text after it succeeded. */
  doneLabel?: string;
  /** Text after it failed. */
  failedLabel?: string;
  /** Receives what the task threw. */
  onError?: (error: unknown) => void;
}

/**
 * A button that shows how its own task is going.
 *
 * ```tsx
 * <AsyncButton label="Pay €24" doneLabel="Paid" onPress={() => api.pay(order)} />
 * ```
 */
export function AsyncButton({
  label,
  onPress,
  doneLabel = 'Done',
  failedLabel = 'Try again',
  onError,
}: AsyncButtonProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('idle');
  const [shakes, setShakes] = useState(0);
  const [natural, setNatural] = useState(0);
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(reset.current);
    };
  }, []);

  const haptic = (style: Haptics.ImpactFeedbackStyle) => {
    if (theme.haptics && Platform.OS !== 'web') void Haptics.impactAsync(style);
  };

  const run = async () => {
    if (!onPress) return;
    clearTimeout(reset.current);
    setPhase('busy');
    AccessibilityInfo.announceForAccessibility(`${label}, in progress`);
    try {
      await onPress();
      if (!alive.current) return;
      haptic(Haptics.ImpactFeedbackStyle.Medium);
      setPhase('done');
      AccessibilityInfo.announceForAccessibility(doneLabel);
    } catch (error) {
      if (!alive.current) return;
      haptic(Haptics.ImpactFeedbackStyle.Heavy);
      setPhase('failed');
      setShakes((n) => n + 1);
      AccessibilityInfo.announceForAccessibility(failedLabel);
      onError?.(error);
    }
    reset.current = setTimeout(() => setPhase('idle'), 2200);
  };

  const busy = phase === 'busy';
  const [text, color, foreground] = {
    idle: [label, theme.accent, theme.onAccent],
    busy: [label, theme.accent, theme.onAccent],
    done: [doneLabel, theme.success, theme.surface],
    failed: [failedLabel, theme.danger, theme.surface],
  }[phase];

  // The background fades between colors over 220 ms, like AnimatedContainer.
  const fade = useSharedValue(1);
  const colors = useRef({ from: color, to: color });
  if (colors.current.to !== color) {
    colors.current = { from: colors.current.to, to: color };
  }
  const { from, to } = colors.current;
  useEffect(() => {
    fade.value = 0;
    fade.value = still ? 1 : withTiming(1, { duration: 220 });
  }, [color, still, fade]);

  const shake = useSpring(shakes, { spring: theme.snappy });
  const open = useSpring(busy ? 0 : 1, { spring: theme.bouncy });

  const outer = useAnimatedStyle(() => ({
    transform: [{ translateX: Math.sin((shake.value - shakes) * Math.PI * 6) * 9 }],
  }));
  const body = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(fade.value, [0, 1], [from, to]) }));
  // Clips the content to a share of its width, centered, as Align(widthFactor) does.
  const clip = useAnimatedStyle(() => {
    if (natural === 0) return {};
    return { width: natural * Math.min(1.15, Math.max(0, open.value)) };
  });
  const content = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, open.value)),
    left: natural === 0 ? 0 : (natural * Math.min(1.15, Math.max(0, open.value)) - natural) / 2,
  }));

  const row = (
    <>
      {phase === 'done' && (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path
            fill={foreground}
            d="M9 16.17 5.53 12.7a.996.996 0 1 0-1.41 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71a.996.996 0 1 0-1.41-1.41L9 16.17z"
          />
        </Svg>
      )}
      <Text style={[styles.label, { color: foreground }]}>{text}</Text>
    </>
  );

  return (
    <Animated.View style={[styles.hug, outer]} accessibilityLiveRegion={phase === 'idle' ? 'none' : 'polite'}>
      <Pressable
        onPress={busy || phase === 'done' || !onPress ? undefined : run}
        accessibilityLabel={busy ? `${label}, in progress` : text}
        accessibilityState={{ busy }}
        radius={26}
      >
        <Animated.View style={[styles.body, { opacity: onPress ? 1 : 0.45 }, body]}>
          {/* Measures the content at its natural width. */}
          <View style={styles.measure} pointerEvents="none" aria-hidden>
            <View style={styles.row} onLayout={(e) => setNatural(e.nativeEvent.layout.width)}>
              {row}
            </View>
          </View>
          <Animated.View style={[styles.clip, natural === 0 ? null : styles.clipFixed, clip]}>
            <Animated.View style={[styles.row, natural === 0 ? null : styles.positioned, content]}>{row}</Animated.View>
          </Animated.View>
          {busy && (
            <View style={styles.spinner} pointerEvents="none">
              <Spinner color={foreground} />
            </View>
          )}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** A turning arc, like Flutter's CircularProgressIndicator with a round cap. */
function Spinner({ color }: { color: string }) {
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear }), -1);
    return () => cancelAnimation(turn);
  }, [turn]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 360}deg` }] }));
  const size = 22;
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
  body: {
    minHeight: 52,
    minWidth: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 26, paddingVertical: 10 },
  measure: { position: 'absolute', top: 0, left: 0, width: 1000, flexDirection: 'row', opacity: 0 },
  clip: { overflow: 'hidden', justifyContent: 'center', alignItems: 'flex-start' },
  clipFixed: { alignSelf: 'center', minHeight: 52 },
  positioned: { position: 'absolute' },
  label: { fontSize: 16, lineHeight: 20, fontWeight: '500', flexShrink: 1 },
  spinner: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
