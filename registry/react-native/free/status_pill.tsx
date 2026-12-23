// ---nihi
// title: Status Pill
// description: A short status with a colored dot whose width springs when the word changes.
// category: display
// tags: status, badge, label, tag, state, order, chip
// use: The state of an order, booking or server in a list.
// avoid: It can be tapped. Use Choice Chips.
// a11y: The word carries the meaning, and the color only supports it.
// motion: The pill resizes smoothly to fit a new word.
// ---

import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

/** Flutter's easeOutBack, so the pill overshoots a little as it resizes. */
const OUT_BACK = Easing.bezier(0.175, 0.885, 0.32, 1.275);

/** Mixes two #RRGGBB colors, like Color.lerp. */
function mix(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t));
  return `rgb(${out.join(', ')})`;
}

/** What a StatusPill means: nothing special, good or finished, needs attention, or failed or blocked. */
export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger';

export interface StatusPillProps {
  /** One or two words. */
  label: string;
  /** Sets the color of the dot and background. */
  tone?: StatusTone;
}

/**
 * A small label for a state.
 *
 * ```tsx
 * <StatusPill label="Delivered" tone="success" />
 * ```
 */
export function StatusPill({ label, tone = 'neutral' }: StatusPillProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const color = { neutral: theme.muted, success: theme.success, warning: theme.warning, danger: theme.danger }[tone];
  const background = mix(theme.surface, color, 0.1);
  const [textWidth, setTextWidth] = useState(0);

  const dot = useSharedValue(color);
  const fill = useSharedValue(background);
  const width = useSharedValue(0);
  const measured = useRef(false);

  useEffect(() => {
    dot.value = still ? color : withTiming(color, { duration: 200 });
    fill.value = still ? background : withTiming(background, { duration: 200 });
  }, [color, background, still]);

  useEffect(() => {
    if (textWidth === 0) return;
    width.value = !measured.current || still ? textWidth : withTiming(textWidth, { duration: 320, easing: OUT_BACK });
    measured.current = true;
  }, [textWidth, still]);

  const pill = useAnimatedStyle(() => ({ backgroundColor: fill.value }));
  const dotStyle = useAnimatedStyle(() => ({ backgroundColor: dot.value }));
  const box = useAnimatedStyle(() => (width.value > 0 ? { width: width.value } : {}));

  return (
    <Animated.View style={[styles.pill, pill]}>
      <Animated.View style={[styles.dot, dotStyle]} />
      <Animated.View style={[styles.clip, box]}>
        <Text
          style={[
            styles.label,
            { color: theme.onSurface },
            textWidth > 0 && { position: 'absolute', width: textWidth + 4 },
          ]}
        >
          {label}
        </Text>
      </Animated.View>
      {/* Measures the word at its own width, wherever the box is while it resizes. */}
      <View style={styles.measure} pointerEvents="none">
        <Text
          style={[styles.label, styles.natural]}
          onLayout={(e) => setTextWidth(Math.ceil(e.nativeEvent.layout.width))}
        >
          {label}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 20,
    overflow: 'hidden',
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  clip: { overflow: 'hidden', flexShrink: 1, height: 14 * 1.35 },
  label: { fontSize: 14, lineHeight: 14 * 1.35, fontWeight: '500' },
  measure: { position: 'absolute', left: 0, top: 0, width: 2000, opacity: 0 },
  natural: { alignSelf: 'flex-start' },
});
