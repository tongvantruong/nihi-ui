// ---nihi
// title: Text Morph
// description: Changes one text into another by moving the letters they share and fading the rest.
// category: effects
// tags: text animation, morph, letters, label, transition, button label
// use: A short label that changes with state, such as "Follow" to "Following".
// avoid: The texts are longer than a few words.
// a11y: Read as the new text only.
// motion: Shared letters slide to their new place with a spring.
// ---

import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

/** Where each letter of a text starts, and the size of the whole line. */
interface Layout {
  xs: number[];
  width: number;
  height: number;
}

/** One letter on its way: where it starts and ends, and how it fades. */
interface Letter {
  char: string;
  from: number;
  to: number;
  kind: 'stays' | 'arrives' | 'leaves';
}

export interface TextMorphProps {
  /** The current text. */
  text: string;
  /** Text style. */
  style?: StyleProp<TextStyle>;
}

/**
 * Text on one line that turns into its next value letter by letter.
 *
 * ```tsx
 * <TextMorph text={following ? 'Following' : 'Follow'} />
 * ```
 */
export function TextMorph({ text, style }: TextMorphProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const given = StyleSheet.flatten(style) ?? {};
  // Body text size and line height unless the style sets them.
  const textStyle: TextStyle = {
    color: theme.onSurface,
    ...(given.fontSize == null ? BODY : null),
    ...given,
  };
  const [layouts, setLayouts] = useState<Record<string, Layout>>({});
  // The change on screen: from one text to another, numbered so letters remount.
  const [change, setChange] = useState({ from: '', to: text, id: 0 });
  const t = useSharedValue(1);
  const started = useRef(0);

  if (change.to !== text) setChange({ from: change.to, to: text, id: change.id + 1 });

  const from = layouts[change.from];
  const to = layouts[change.to];
  const ready = to != null && (change.from === '' || from != null);

  useEffect(() => {
    if (!ready || started.current === change.id) return;
    started.current = change.id;
    if (change.id === 0) return;
    t.value = 0;
    t.value = still ? 1 : withSpring(1, theme.smooth);
  }, [ready, change.id, still, t, theme.smooth]);

  const measured = (key: string) => (layout: Layout) => setLayouts((all) => ({ ...all, [key]: layout }));
  const pending = [change.from, change.to].filter((key) => key !== '' && layouts[key] == null);

  const letters = ready ? pair(change.from, change.to, from, to) : [];
  const box = useAnimatedStyle(() => {
    const before = from?.width ?? 0;
    const after = to?.width ?? 0;
    return { width: Math.max(0, before + (after - before) * t.value) };
  }, [from, to]);

  return (
    <View accessible accessibilityRole="text" accessibilityLabel={text}>
      {pending.map((key) => (
        <Measure key={key} text={key} style={textStyle} onMeasured={measured(key)} />
      ))}
      <Animated.View style={[{ height: to?.height ?? 0 }, box]}>
        {letters.map((letter, i) => (
          <MovingLetter key={`${change.id}-${i}`} letter={letter} t={t} style={textStyle} />
        ))}
      </Animated.View>
    </View>
  );
}

/** Pairs equal letters from left to right; the rest arrive or leave. */
function pair(from: string, to: string, before: Layout | undefined, after: Layout): Letter[] {
  const old = Array.from(from);
  const next = Array.from(to);
  const used = new Set<number>();
  const letters: Letter[] = [];
  next.forEach((char, i) => {
    const end = after.xs[i];
    const match = old.findIndex((c, j) => !used.has(j) && c === char);
    if (match < 0 || before == null) {
      letters.push({ char, from: end, to: end, kind: 'arrives' });
    } else {
      used.add(match);
      letters.push({ char, from: before.xs[match], to: end, kind: 'stays' });
    }
  });
  old.forEach((char, j) => {
    if (!used.has(j) && before != null)
      letters.push({
        char,
        from: before.xs[j],
        to: before.xs[j],
        kind: 'leaves',
      });
  });
  return letters;
}

function MovingLetter({ letter, t, style }: { letter: Letter; t: SharedValue<number>; style: StyleProp<TextStyle> }) {
  const { from, to, kind } = letter;
  const animated = useAnimatedStyle(() => {
    const p = t.value;
    const x = from + (to - from) * p;
    const y = kind === 'arrives' ? (1 - p) * 8 : kind === 'leaves' ? -p * 8 : 0;
    const alpha = kind === 'arrives' ? p : kind === 'leaves' ? 1 - p * 1.6 : 1;
    return {
      opacity: Math.min(1, Math.max(0, alpha)),
      transform: [{ translateX: x }, { translateY: y }],
    };
  });
  return (
    <Animated.View style={[styles.letter, animated]}>
      <Text style={style}>{letter.char}</Text>
    </Animated.View>
  );
}

/** Lays a text out letter by letter, out of sight, to learn where each one goes. */
function Measure({
  text,
  style,
  onMeasured,
}: {
  text: string;
  style: StyleProp<TextStyle>;
  onMeasured: (layout: Layout) => void;
}) {
  const chars = Array.from(text);
  const xs = useRef<number[]>([]);
  const seen = useRef(0);
  const row = useRef<{ width: number; height: number } | null>(null);
  const report = () => {
    if (row.current && seen.current === chars.length) onMeasured({ xs: xs.current, ...row.current });
  };
  return (
    <View
      style={styles.measure}
      onLayout={(e: LayoutChangeEvent) => {
        row.current = {
          width: e.nativeEvent.layout.width,
          height: e.nativeEvent.layout.height,
        };
        report();
      }}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      aria-hidden
    >
      {chars.map((char, i) => (
        <Text
          key={i}
          style={style}
          onLayout={(e: LayoutChangeEvent) => {
            if (xs.current[i] == null) seen.current += 1;
            xs.current[i] = e.nativeEvent.layout.x;
            report();
          }}
        >
          {char}
        </Text>
      ))}
    </View>
  );
}

const BODY = { fontSize: 14, lineHeight: 14 * 1.45 };

const styles = StyleSheet.create({
  letter: { position: 'absolute', left: 0, top: 0 },
  measure: {
    position: 'absolute',
    flexDirection: 'row',
    opacity: 0,
    pointerEvents: 'none',
  },
});
