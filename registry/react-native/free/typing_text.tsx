// ---nihi
// title: Typing Text
// description: Streams text in as if it were being typed, following live updates from an assistant.
// category: effects
// tags: typewriter, streaming, ai, chat, typing, assistant, llm
// use: Showing an assistant's answer while it arrives.
// avoid: The text is ready and people are waiting to read it.
// a11y: Screen readers get the full text, not one letter at a time.
// motion: Types faster when it falls behind, so it never lags far after the source.
// ---

import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

export interface TypingTextProps {
  /** Everything received so far. */
  text: string;
  /** Text style. */
  style?: StyleProp<TextStyle>;
  /** Slowest speed. */
  charactersPerSecond?: number;
  /** Called whenever it has caught up with `text`. */
  onDone?: () => void;
}

/**
 * Text that types itself. Pass a longer `text` at any time, and it continues
 * where it was.
 *
 * ```tsx
 * <TypingText text={answerSoFar} onDone={showActions} />
 * ```
 */
export function TypingText({ text, style, charactersPerSecond = 45, onDone }: TypingTextProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  // Whole characters, so emoji and accented letters are never cut in half.
  const characters = Array.from(text);
  const length = characters.length;
  const [shown, setShown] = useState(0);
  const typed = useRef(0);
  const before = useRef(text);
  const latest = useRef({ length, charactersPerSecond, onDone });
  latest.current = { length, charactersPerSecond, onDone };

  if (before.current !== text) {
    // A text that isn't a continuation starts over.
    if (!text.startsWith(before.current)) typed.current = 0;
    before.current = text;
  }

  useEffect(() => {
    if (still) {
      typed.current = length;
      setShown(length);
      return;
    }
    if (typed.current >= length) return;
    let frame = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      const seconds = last == null ? 0 : (now - last) / 1000;
      last = now;
      const { length: total, charactersPerSecond: slowest } = latest.current;
      const speed = Math.max(slowest, (total - typed.current) * 1.2);
      typed.current = Math.min(total, typed.current + speed * seconds);
      setShown(Math.floor(typed.current));
      if (typed.current >= total) {
        latest.current.onDone?.();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, length, still]);

  const count = Math.min(shown, Math.floor(typed.current), length);
  const typing = typed.current < length;
  return (
    <Text accessibilityLabel={text} style={[styles.text, { color: theme.onSurface }, style]}>
      {characters.slice(0, count).join('')}
      {typing && <View style={[styles.cursor, { backgroundColor: theme.accent }]} />}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 17, lineHeight: 17 * 1.5 },
  cursor: { width: 9, height: 9, borderRadius: 4.5, marginStart: 4 },
});
