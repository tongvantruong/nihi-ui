// ---nihi
// title: Spring Accordion
// description: Sections that spring open and closed, pushing the ones below them along.
// category: lists
// tags: accordion, expansion, collapse, faq, details, disclosure, spring
// use: Questions and answers, or details that most people skip.
// avoid: Everyone needs the content. Show it.
// keys: Tab = Moves between headers | Enter or Space = Opens or closes
// a11y: Headers announce whether they are expanded.
// motion: Sections push the ones below along with one shared spring.
// ---

import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

/** A #RRGGBB or rgb(a) color with its opacity multiplied by `a`. */
function withAlpha(color: string, a: number): string {
  if (color.startsWith('#') && color.length === 7) {
    const n = parseInt(color.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }
  const parts = color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 1];
  return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${(parts[3] ?? 1) * a})`;
}

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no ring. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

/** One section of a SpringAccordion. */
export interface SpringAccordionItem {
  /** Always visible. Pressing it opens the section. */
  title: string;
  /** Shown while the section is open. A string gets the quiet body style. */
  content: ReactNode;
}

export interface SpringAccordionProps {
  /** The sections, in order. */
  items: SpringAccordionItem[];
  /** The section that starts open, if any. */
  initiallyOpen?: number;
  /** Whether several sections can be open at once. */
  allowMultiple?: boolean;
}

/**
 * A list of sections that open and close.
 *
 * ```tsx
 * <SpringAccordion
 *   items={[
 *     { title: 'Can I cancel at any time?', content: 'Yes. You keep access until the period ends.' },
 *   ]}
 * />
 * ```
 */
export function SpringAccordion({ items, initiallyOpen, allowMultiple = false }: SpringAccordionProps) {
  const theme = useNiHiTheme();
  const [open, setOpen] = useState<number[]>(initiallyOpen == null ? [] : [initiallyOpen]);
  const toggle = (index: number) =>
    setOpen((now) =>
      now.includes(index) ? now.filter((i) => i !== index) : allowMultiple ? [...now, index] : [index],
    );
  const line = withAlpha(theme.track, 0.3);
  return (
    <View style={styles.list}>
      {items.map((item, i) => (
        <Fragment key={i}>
          {i > 0 && <View style={[styles.line, { backgroundColor: line }]} />}
          <Section item={item} open={open.includes(i)} onToggle={() => toggle(i)} />
        </Fragment>
      ))}
    </View>
  );
}

function Section({ item, open, onToggle }: { item: SpringAccordionItem; open: boolean; onToggle: () => void }) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  // 0 when closed, 1 when open.
  const reveal = useSharedValue(open ? 1 : 0);
  const height = useSharedValue(0);
  const [focused, setFocused] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    reveal.value = still ? (open ? 1 : 0) : withSpring(open ? 1 : 0, open ? theme.smooth : theme.snappy);
  }, [open, still, reveal, theme]);

  const body = useAnimatedStyle(() => ({
    height: height.value * Math.max(0, reveal.value),
    opacity: Math.min(Math.max(reveal.value, 0), 1),
  }));
  const vertical = useAnimatedStyle(() => ({ transform: [{ rotate: `${90 + reveal.value * 90}deg` }] }));
  const horizontal = useAnimatedStyle(() => ({ transform: [{ rotate: `${reveal.value * 180}deg` }] }));

  return (
    <View>
      <Pressable
        onPress={onToggle}
        onFocus={(event) => setFocused(keyboardFocus(event))}
        onBlur={() => setFocused(false)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [
          styles.header,
          { borderRadius: theme.radiusSmall },
          pressed && { backgroundColor: theme.fill },
          focused && { outlineWidth: 2, outlineColor: theme.onSurface, outlineStyle: 'solid' },
        ]}
      >
        <Text style={[styles.title, { color: theme.onSurface }]}>{item.title}</Text>
        <View style={styles.plus}>
          <Animated.View style={[styles.bar, { backgroundColor: theme.muted }, vertical]} />
          <Animated.View style={[styles.bar, { backgroundColor: theme.muted }, horizontal]} />
        </View>
      </Pressable>
      <Animated.View
        style={[styles.clip, body]}
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        aria-hidden={!open}
        pointerEvents={open ? 'auto' : 'none'}
      >
        <View
          style={styles.content}
          onLayout={(event) => {
            height.value = event.nativeEvent.layout.height;
          }}
        >
          {typeof item.content === 'string' ? (
            <Text style={[styles.text, { color: theme.muted }]}>{item.content}</Text>
          ) : (
            item.content
          )}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { alignSelf: 'stretch' },
  line: { height: 1 },
  header: {
    minHeight: 56,
    paddingHorizontal: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  title: { flex: 1, fontSize: 16, lineHeight: 16 * 1.45, fontWeight: '500' },
  plus: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', width: 14, height: 2, borderRadius: 1 },
  clip: { overflow: 'hidden' },
  content: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 8, paddingBottom: 20 },
  text: { fontSize: 14, lineHeight: 21 },
});
