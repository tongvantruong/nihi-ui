// ---nihi
// title: Inline Banner
// description: An information, success, warning or error message that unfolds in the page and can be dismissed.
// category: feedback
// tags: banner, alert, info, warning, error, success, notice, message
// use: A message that belongs to a part of the page and stays until it is handled.
// avoid: The message can disappear on its own. Use Toast Stack.
// keys: Tab = Moves to the action and the close button
// a11y: Announced when it appears. The icon has a word, so the kind of message doesn't depend on color.
// motion: Pushes the content below it down with a spring, and gives the space back.
// ---

import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

/** What an InlineBanner is about. */
export type BannerKind =
  /** Something worth knowing. */
  | 'info'
  /** Something worked. */
  | 'success'
  /** Something needs attention soon. */
  | 'warning'
  /** Something failed. */
  | 'error';

/** The word read before the title, and the Material icon drawn at the start. */
const KINDS: Record<BannerKind, { word: string; icon: string }> = {
  info: {
    word: 'Information',
    icon: 'M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z',
  },
  success: {
    word: 'Success',
    icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm4.88-13.29L10 13.59l-2.88-2.88a.996.996 0 1 0-1.41 1.41l3.59 3.59c.39.39 1.02.39 1.41 0l7.59-7.59a.996.996 0 0 0 0-1.41c-.39-.39-1.03-.39-1.42 0z',
  },
  warning: {
    word: 'Warning',
    icon: 'M12 5.99 19.53 19H4.47L12 5.99M2.74 18c-.77 1.33.19 3 1.73 3h15.06c1.54 0 2.5-1.67 1.73-3L13.73 4.99c-.77-1.33-2.69-1.33-3.46 0L2.74 18zM11 11v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zm0 5h2v2h-2z',
  },
  error: {
    word: 'Error',
    icon: 'M12 7c.55 0 1 .45 1 1v4c0 .55-.45 1-1 1s-1-.45-1-1V8c0-.55.45-1 1-1zm-.01-5C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm1-3h-2v-2h2v2z',
  },
};

const CLOSE =
  'M18.3 5.71a.996.996 0 0 0-1.41 0L12 10.59 7.11 5.7A.996.996 0 1 0 5.7 7.11L10.59 12 5.7 16.89a.996.996 0 1 0 1.41 1.41L12 13.41l4.89 4.89a.996.996 0 1 0 1.41-1.41L13.41 12l4.89-4.89c.38-.38.38-1.02 0-1.4z';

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

export interface InlineBannerProps {
  /** What happened. */
  title: string;
  /** What it means or what to do. */
  message?: string;
  /** Sets the color and icon. */
  kind?: BannerKind;
  /** Whether it takes up space. Changes are animated. */
  visible?: boolean;
  /** Text of the button under the message. */
  actionLabel?: string;
  /** Called by the button. */
  onAction?: () => void;
  /** Shows a close button when set. */
  onDismiss?: () => void;
}

/**
 * A message inside the page.
 *
 * ```tsx
 * <InlineBanner
 *   visible={offline}
 *   kind="warning"
 *   title="You are offline"
 *   message="Changes are sent when you reconnect."
 * />
 * ```
 */
export function InlineBanner({
  title,
  message,
  kind = 'info',
  visible = true,
  actionLabel,
  onAction,
  onDismiss,
}: InlineBannerProps) {
  const theme = useNiHiTheme();
  const t = useSpring(visible ? 1 : 0);
  const [height, setHeight] = useState(0);
  const [gone, setGone] = useState(!visible);
  const { word, icon } = KINDS[kind];
  const color = { info: theme.onSurface, success: theme.success, warning: theme.warning, error: theme.danger }[kind];

  // Announced when it comes back, and removed once it has folded away.
  const first = useRef(true);
  useEffect(() => {
    if (visible) {
      setGone(false);
      if (!first.current) AccessibilityInfo.announceForAccessibility(`${word}, ${title}`);
    }
    first.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  useAnimatedReaction(
    () => !visible && t.value <= 0.001,
    (folded, before) => {
      if (folded && !before) runOnJS(setGone)(true);
    },
    [visible],
  );

  const fold = useAnimatedStyle(() => {
    const shown = Math.min(1, Math.max(0, t.value));
    return height === 0 ? { opacity: shown } : { height: height * shown, opacity: shown };
  });

  if (gone && !visible) return <View style={styles.stretch} />;

  return (
    <Animated.View style={[styles.stretch, styles.clip, fold]}>
      <View
        accessibilityLiveRegion="polite"
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        style={[
          styles.banner,
          height === 0 ? null : styles.measured,
          { backgroundColor: mix(theme.surface, color, 0.07), borderRadius: theme.radiusMedium },
        ]}
      >
        <View accessible accessibilityRole="image" accessibilityLabel={word} style={styles.icon}>
          <Svg width={22} height={22} viewBox="0 0 24 24">
            <Path fill={color} d={icon} />
          </Svg>
        </View>
        <View style={styles.texts}>
          <Text style={[styles.title, { color: theme.onSurface }]}>{title}</Text>
          {message != null && <Text style={[styles.message, { color: theme.muted }]}>{message}</Text>}
          {actionLabel != null && (
            <View style={styles.actionRow}>
              <Pressable onPress={onAction} accessibilityLabel={actionLabel} radius={8}>
                <View style={styles.action}>
                  <Text style={[styles.actionLabel, { color: theme.onSurface }]}>{actionLabel}</Text>
                </View>
              </Pressable>
            </View>
          )}
        </View>
        {onDismiss ? (
          <Pressable onPress={onDismiss} accessibilityLabel="Dismiss" radius={22}>
            <View style={styles.close}>
              <Svg width={20} height={20} viewBox="0 0 24 24">
                <Path fill={theme.muted} d={CLOSE} />
              </Svg>
            </View>
          </Pressable>
        ) : (
          <View style={{ width: 12 }} />
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stretch: { alignSelf: 'stretch' },
  clip: { overflow: 'hidden', justifyContent: 'center' },
  banner: { flexDirection: 'row', alignItems: 'flex-start', paddingStart: 16, paddingEnd: 4 },
  // Laid out at full height and centered while the clip around it grows, as Align does.
  measured: { position: 'absolute', left: 0, right: 0 },
  icon: { paddingTop: 14, marginEnd: 12 },
  texts: { flex: 1, paddingVertical: 14, alignItems: 'flex-start' },
  title: { fontSize: 16, lineHeight: 16 * 1.35, fontWeight: '500' },
  message: { fontSize: 15, lineHeight: 15 * 1.4 },
  actionRow: { flexDirection: 'row' },
  action: { minHeight: 44, minWidth: 44, justifyContent: 'center' },
  actionLabel: { fontSize: 15, lineHeight: 20, fontWeight: '600', textDecorationLine: 'underline' },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
