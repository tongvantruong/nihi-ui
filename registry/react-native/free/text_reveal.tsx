// ---nihi
// title: Text Reveal
// description: A headline whose words rise into place one after another.
// category: effects
// tags: text animation, headline, reveal, stagger, words, title, intro
// use: One headline on a welcome or result screen.
// avoid: Body text, or anything people read often.
// a11y: Read as one sentence. Reduced motion shows the text at once.
// motion: Each word rises out of its own line 45 milliseconds after the one before it.
// ---

import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useSpring } from './spring_builder';
import { useNiHiTheme } from '../theme/nihi_theme';

export interface TextRevealProps {
  /** The headline. */
  text: string;
  /** Text style. */
  style?: StyleProp<TextStyle>;
  /** How lines are aligned. */
  alignment?: 'start' | 'center' | 'end';
  /** Time between two words, in milliseconds. */
  stagger?: number;
}

/**
 * Text that arrives word by word. It plays when it mounts, and again with a
 * new `key`.
 *
 * ```tsx
 * <TextReveal text="Good morning, Mara" style={{ fontSize: 28 }} />
 * ```
 */
export function TextReveal({ text, style, alignment = 'start', stagger = 45 }: TextRevealProps) {
  const theme = useNiHiTheme();
  const given = StyleSheet.flatten(style) ?? {};
  // Body text size and line height unless the style sets them.
  const flat: TextStyle = {
    color: theme.onSurface,
    ...(given.fontSize == null ? BODY : null),
    ...given,
  };
  const space = (flat.fontSize ?? 14) * 0.27;
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={text}
      style={[styles.wrap, { columnGap: space, justifyContent: JUSTIFY[alignment] }]}
    >
      {text.split(' ').map((word, i) => (
        <Word key={i} word={word} delay={stagger * i} style={flat} />
      ))}
    </View>
  );
}

const BODY = { fontSize: 14, lineHeight: 14 * 1.45 };
const JUSTIFY = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
} as const;

function Word({ word, delay, style }: { word: string; delay: number; style: TextStyle }) {
  const t = useSpring(0, { from: 1, delay });
  const rise = useAnimatedStyle(() => ({
    transform: [{ translateY: `${t.value * 100}%` }],
  }));
  return (
    <View style={styles.clip} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={rise}>
        <Text style={style}>{word}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  clip: { overflow: 'hidden' },
});
