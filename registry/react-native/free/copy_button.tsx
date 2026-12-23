// ---nihi
// title: Copy Button
// description: Copies text to the clipboard and turns into a check mark to confirm it.
// category: buttons
// tags: copy, clipboard, code, share, link, confirm
// use: People take a code, link or address somewhere else.
// avoid: The text is short and easy to select, and copying is rare.
// keys: Enter or Space = Copies the text
// a11y: "Copied" is announced, so the result doesn't depend on seeing the icon.
// motion: The icon flips into a check mark and flips back after two seconds.
// ---

import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

export interface CopyButtonProps {
  /** What to put on the clipboard. */
  text: string;
  /** Label before copying. */
  label?: string;
  /** Label after copying. */
  copiedLabel?: string;
  /** Called after the text is on the clipboard. */
  onCopied?: () => void;
}

/**
 * Copies `text` when pressed.
 *
 * ```tsx
 * <CopyButton text={inviteLink} label="Copy link" />
 * ```
 */
export function CopyButton({ text, label = 'Copy', copiedLabel = 'Copied', onCopied }: CopyButtonProps) {
  const theme = useNiHiTheme();
  const [copied, setCopied] = useState(false);
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  const t = useSpring(copied ? 1 : 0, { spring: theme.bouncy });
  useEffect(() => () => clearTimeout(reset.current), []);

  const copy = async () => {
    await Clipboard.setStringAsync(text);
    onCopied?.();
    setCopied(true);
    AccessibilityInfo.announceForAccessibility(copiedLabel);
    clearTimeout(reset.current);
    reset.current = setTimeout(() => setCopied(false), 2000);
  };

  // The icon flattens to nothing halfway, swaps, and opens out again.
  const flip = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.abs(1 - 2 * t.value) }] }));
  const copyIcon = useAnimatedStyle(() => ({ opacity: t.value < 0.5 ? 1 : 0 }));
  const checkIcon = useAnimatedStyle(() => ({ opacity: t.value < 0.5 ? 0 : 1 }));
  const labelStyle = [styles.label, { color: theme.onSurface }];

  return (
    <Pressable
      onPress={copy}
      accessibilityLabel={copied ? copiedLabel : label}
      radius={24}
      haptics
      style={[styles.button, { backgroundColor: theme.fill }]}
    >
      <Animated.View style={[styles.icon, flip]}>
        <Animated.View style={[StyleSheet.absoluteFill, copyIcon]}>
          <Svg width={19} height={19} viewBox="0 0 24 24">
            <Path
              fill={theme.onSurface}
              d="M15 20H5V7c0-.55-.45-1-1-1s-1 .45-1 1v13c0 1.1.9 2 2 2h10c.55 0 1-.45 1-1s-.45-1-1-1zm5-4V4c0-1.1-.9-2-2-2H9c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h9c1.1 0 2-.9 2-2zm-2 0H9V4h9v12z"
            />
          </Svg>
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, checkIcon]}>
          <Svg width={19} height={19} viewBox="0 0 24 24">
            <Path
              fill={theme.success}
              d="M8.79 15.88 5.32 12.41a.996.996 0 1 0-1.41 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.09 7.41a.996.996 0 1 0-1.41-1.41L8.79 15.88z"
            />
          </Svg>
        </Animated.View>
      </Animated.View>
      {/* Both labels share the space, so the width never jumps. */}
      <View>
        <View style={styles.sizer} aria-hidden>
          <Text style={labelStyle}>{label}</Text>
          <Text style={labelStyle}>{copiedLabel}</Text>
        </View>
        <Fade shown={!copied} style={labelStyle} text={label} />
        <Fade shown={copied} style={labelStyle} text={copiedLabel} />
      </View>
    </Pressable>
  );
}

function Fade({ shown, text, style }: { shown: boolean; text: string; style: object[] }) {
  const opacity = useSharedValue(shown ? 1 : 0);
  useEffect(() => {
    opacity.value = withTiming(shown ? 1 : 0, { duration: 140 });
  }, [shown, opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.Text style={[...style, styles.overlay, animated]} numberOfLines={1}>
      {text}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  icon: { width: 19, height: 19 },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  // Laid out for its width only: as wide as the longer label, one line high.
  sizer: { height: 20, overflow: 'hidden', opacity: 0 },
  overlay: { position: 'absolute', top: 0, left: 0 },
});
