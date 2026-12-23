// ---nihi
// title: Alphabet List
// description: A contact list with sticky letters and an A to Z strip that bulges under the finger.
// category: navigation
// tags: contacts, alphabet, index, section list, fast scroll, sticky header
// use: Long alphabetical lists such as contacts, countries or artists.
// avoid: The list has fewer than about thirty rows.
// a11y: The strip is one adjustable control that announces the letter it jumps to.
// motion: Letters near the finger swell outward in a wave.
// ---

import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import {
  I18nManager,
  PixelRatio,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

export interface AlphabetListProps {
  /** The rows. They are sorted for you. */
  names: string[];
  /** Called with the tapped name. */
  onPress?: (name: string) => void;
}

/**
 * An alphabetical list with a letter strip at its edge. It fills its parent.
 *
 * Rows all have the same height, so jumping to a letter is instant however
 * long the list is.
 *
 * ```tsx
 * <AlphabetList names={contacts.map((c) => c.name)} onPress={openContact} />
 * ```
 */
export function AlphabetList({ names, onPress }: AlphabetListProps) {
  const theme = useNiHiTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const [letter, setLetter] = useState(0);
  const [finger, setFinger] = useState<number | null>(null);
  const [stripHeight, setStripHeight] = useState(0);
  const fingerRef = useRef<number | null>(null);
  const letterRef = useRef(0);
  letterRef.current = letter;

  const sections = useMemo(() => {
    const sorted = [...names].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    const grouped = new Map<string, string[]>();
    for (const name of sorted) {
      const key = name.length === 0 ? '#' : name[0]!.toUpperCase();
      grouped.set(key, [...(grouped.get(key) ?? []), name]);
    }
    return [...grouped.entries()];
  }, [names]);
  useEffect(() => setLetter(0), [sections]);

  // Rows and section letters grow with the text size, letters up to twice as large.
  const scale = PixelRatio.getFontScale();
  const header = Math.max(36, Math.min(scale, 2) * 15 * 1.3 + 14);
  const row = Math.max(52, scale * 16 * 1.5 + 20);
  const starts = useMemo(() => {
    let sum = 0;
    return sections.map(([, list]) => {
      const start = sum;
      sum += header + list.length * row;
      return start;
    });
  }, [sections, header, row]);

  /** Marks the letter whose section is at the top while the list scrolls. */
  const follow = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (fingerRef.current != null) return;
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const top = contentOffset.y + 1;
    let current = 0;
    starts.forEach((start, i) => {
      if (start <= top) current = i;
    });
    // At the very end the last sections can't reach the top, so the last one wins.
    if (contentOffset.y >= contentSize.height - layoutMeasurement.height - 1) current = sections.length - 1;
    if (current !== letterRef.current) setLetter(current);
  };

  const jump = (to: number) => {
    const next = Math.min(Math.max(to, 0), sections.length - 1);
    if (next === letterRef.current && fingerRef.current == null) return;
    if (next !== letterRef.current && theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    scroller.current?.scrollTo({ y: starts[next] ?? 0, animated: false });
    letterRef.current = next;
    setLetter(next);
  };

  const slot = sections.length > 0 ? Math.min(20, stripHeight / sections.length) : 20;
  const touch = (y: number) => {
    const at = (y - (stripHeight - slot * sections.length) / 2) / slot;
    fingerRef.current = at;
    setFinger(at);
    jump(Math.floor(at));
  };
  const release = () => {
    fingerRef.current = null;
    setFinger(null);
  };
  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 0,
    onBegin: (event) => touch(event.y),
    onUpdate: (event) => touch(event.y),
    onFinalize: () => release(),
  });

  const children: ReactElement[] = [];
  const sticky: number[] = [];
  sections.forEach(([key, list]) => {
    sticky.push(children.length);
    children.push(
      <View key={`h-${key}`} style={[styles.header, { height: header, backgroundColor: theme.surface }]}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={2} style={[styles.letter, { color: theme.muted }]}>
          {key}
        </Text>
      </View>,
    );
    children.push(
      <View key={`s-${key}`}>
        {list.map((name, i) => (
          <Pressable
            key={`${name}-${i}`}
            disabled={onPress == null}
            onPress={() => onPress?.(name)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, { height: row }, pressed && { backgroundColor: theme.fill }]}
          >
            <Text numberOfLines={1} style={[styles.name, { color: theme.onSurface }]}>
              {name}
            </Text>
          </Pressable>
        ))}
      </View>,
    );
  });

  const letters = sections.map(([key]) => key);
  return (
    <View style={styles.root}>
      <ScrollView
        ref={scroller}
        style={styles.fill}
        stickyHeaderIndices={sticky}
        onScroll={follow}
        scrollEventThrottle={16}
      >
        {children}
      </ScrollView>
      {letters.length > 0 && (
        <GestureDetector gesture={pan}>
          <View
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel="Jump to letter"
            accessibilityValue={{ text: letters[letter] }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(event) =>
              jump(letterRef.current + (event.nativeEvent.actionName === 'increment' ? 1 : -1))
            }
            onLayout={(event) => setStripHeight(event.nativeEvent.layout.height)}
            style={styles.strip}
          >
            {letters.map((key, i) => (
              <StripLetter
                key={key}
                letter={key}
                slot={slot}
                near={finger == null ? 0 : Math.exp(-((i + 0.5 - finger) ** 2) / 3)}
                color={i === letter ? theme.accent : theme.muted}
              />
            ))}
          </View>
        </GestureDetector>
      )}
    </View>
  );
}

function StripLetter({ letter, slot, near, color }: { letter: string; slot: number; near: number; color: string }) {
  const still = useReducedMotion();
  const swell = useSharedValue(near);
  useEffect(() => {
    swell.value = still ? 0 : withTiming(near, { duration: 120, easing: Easing.out(Easing.quad) });
  }, [near, still, swell]);
  const rtl = I18nManager.isRTL;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: (rtl ? 34 : -34) * swell.value }, { scale: 1 + 0.9 * swell.value }],
  }));
  const size = Math.min(13, slot * 0.8);
  return (
    <Animated.View style={[styles.slot, { height: slot }, style]}>
      <Text allowFontScaling={false} style={[styles.stripText, { color, fontSize: size, lineHeight: size }]}>
        {letter}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  fill: { flex: 1 },
  header: { justifyContent: 'center', paddingHorizontal: 20 },
  letter: { fontSize: 15, lineHeight: 15 * 1.3, fontWeight: '600' },
  row: { justifyContent: 'center', paddingHorizontal: 20 },
  name: { fontSize: 16, lineHeight: 24 },
  strip: { width: 44, justifyContent: 'center' },
  slot: { alignItems: 'center', justifyContent: 'center' },
  stripText: { fontWeight: '600' },
});
