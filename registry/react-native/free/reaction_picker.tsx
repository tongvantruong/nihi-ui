// ---nihi
// title: Reaction Picker
// description: Long-press a message and a bar of emoji springs out above it. Slide across to choose, let go to pick.
// category: feedback
// tags: reaction, emoji, long press, chat, message, picker, slide, badge
// use: Quick reactions on chat messages, comments or posts.
// avoid: The reaction changes something important. Use a clear button instead.
// keys: Escape = Closes the bar
// a11y: The message has a "React" action, and tapToOpen opens the bar with a tap. Every emoji is a button with its name.
// motion: The bar springs up from the message, the emoji under the finger grows with its name, and the chosen badge pops in. Reduced motion shows and hides them at once.
// ---

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable as NativePressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

/** One choice in a ReactionPicker. */
export interface Reaction {
  /** The emoji shown. */
  emoji: string;
  /** Its name, shown while hovered and read by screen readers. */
  label: string;
}

/** Love, laugh, wow, sad, angry and thumbs up. */
export const defaultReactions: Reaction[] = [
  { emoji: '❤️', label: 'Love' },
  { emoji: '😂', label: 'Haha' },
  { emoji: '😮', label: 'Wow' },
  { emoji: '😢', label: 'Sad' },
  { emoji: '😡', label: 'Angry' },
  { emoji: '👍', label: 'Like' },
];

const CELL = 44;
const PAD = 6;
const GAP = 8;
const BAR = CELL + PAD * 2;

export interface ReactionPickerProps {
  /** The message the reactions belong to. */
  children: ReactNode;
  /** Called with the picked reaction, or null when the chosen one is picked again. */
  onSelect: (reaction: Reaction | null) => void;
  /** The reaction shown as a badge. */
  selected?: Reaction | null;
  /** The choices, from left to right. Six fit a phone comfortably. */
  reactions?: Reaction[];
  /** Whether a tap opens the bar too, for people who can't long-press. */
  tapToOpen?: boolean;
  /** Whether the bar and badge line up with the end edge, for your own messages on the right. */
  alignEnd?: boolean;
  /** Name of the action that opens the bar, read by screen readers. */
  accessibilityLabel?: string;
}

const same = (a?: Reaction | null, b?: Reaction | null) => a != null && b != null && a.emoji === b.emoji;

/**
 * Wraps a message so a long press opens a bar of reactions above it.
 *
 * Keep the finger down and slide to choose, or let go and tap one. The chosen
 * reaction shows as a badge on the message's bottom corner, and picking it
 * again removes it. Leave room above the message for the bar.
 *
 * ```tsx
 * <ReactionPicker selected={message.reaction} onSelect={(reaction) => react(message, reaction)}>
 *   <ChatBubble message={message} />
 * </ReactionPicker>
 * ```
 */
export function ReactionPicker({
  children,
  onSelect,
  selected,
  reactions = defaultReactions,
  tapToOpen = false,
  alignEnd = false,
  accessibilityLabel = 'React',
}: ReactionPickerProps) {
  const theme = useNiHiTheme();
  const [shown, setShown] = useState(false);
  // Stays true through the exit, so the bar can leave before unmounting.
  const [mounted, setMounted] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t = useSpring(shown ? 1 : 0, { from: 0, spring: shown ? theme.bouncy : theme.snappy });

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const open = () => {
    if (timer.current) clearTimeout(timer.current);
    setMounted(true);
    setShown(true);
    setHover(null);
    if (theme.haptics && Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const close = () => {
    setShown(false);
    setHover(null);
    if (timer.current) clearTimeout(timer.current);
    // Leaves the tree once the exit has finished.
    timer.current = setTimeout(() => setMounted(false), 240);
  };

  const pick = (index: number) => {
    const reaction = reactions[index];
    close();
    onSelect(same(reaction, selected) ? null : reaction);
  };

  const barWidth = reactions.length * CELL + PAD * 2;
  const barLeft = alignEnd ? width - barWidth : 0;
  const count = reactions.length;

  const slide = (index: number | null) => {
    if (index === hover) return;
    setHover(index);
    if (index != null && theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
  };
  const release = (index: number | null) => {
    // Released away from the bar: it stays open for a tap.
    if (index != null) pick(index);
  };

  const pan = usePanGesture({
    activateAfterLongPress: 450,
    onActivate: () => {
      'worklet';
      runOnJS(open)();
    },
    onUpdate: (event) => {
      'worklet';
      // The bar sits GAP above the message, so its top is at -(BAR + GAP).
      const top = -(BAR + GAP);
      const inside = event.y >= top - 48 && event.y <= top + BAR + 72;
      const i = Math.floor((event.x - barLeft - PAD) / CELL);
      runOnJS(slide)(inside && i >= 0 && i < count ? i : null);
    },
    onDeactivate: (event) => {
      'worklet';
      const top = -(BAR + GAP);
      const inside = event.y >= top - 48 && event.y <= top + BAR + 72;
      const i = Math.floor((event.x - barLeft - PAD) / CELL);
      runOnJS(release)(inside && i >= 0 && i < count ? i : null);
    },
  });

  const bar = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, t.value)),
    transform: [{ scale: 0.4 + 0.6 * t.value }],
  }));

  return (
    <View
      style={styles.anchor}
      onKeyDown={(event) => {
        if (event.nativeEvent.key === 'Escape') close();
      }}
    >
      {mounted && (
        <NativePressable
          onPress={close}
          style={styles.backdrop}
          accessible={false}
          importantForAccessibility="no"
          pointerEvents={shown ? 'auto' : 'none'}
        />
      )}
      <GestureDetector gesture={pan}>
        <View
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          accessible
          accessibilityActions={[
            ...(tapToOpen ? [{ name: 'activate' }] : []),
            { name: 'longpress', label: accessibilityLabel },
          ]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === 'longpress' || tapToOpen) open();
          }}
          accessibilityValue={selected ? { text: `Reacted ${selected.label}` } : undefined}
        >
          <NativePressable
            onPress={tapToOpen ? open : undefined}
            accessible={false}
            style={{ paddingBottom: selected ? 12 : 0 }}
          >
            {children}
          </NativePressable>
          {selected && <Badge key={selected.emoji} emoji={selected.emoji} alignEnd={alignEnd} />}
        </View>
      </GestureDetector>
      {mounted && (
        <Animated.View
          pointerEvents={shown ? 'box-none' : 'none'}
          style={[
            styles.bar,
            {
              bottom: '100%',
              marginBottom: GAP,
              backgroundColor: theme.surface,
              borderColor: theme.line,
              shadowColor: theme.shadow,
              transformOrigin: alignEnd ? 'right bottom' : 'left bottom',
            },
            alignEnd ? { right: 0 } : { left: 0 },
            bar,
          ]}
        >
          {reactions.map((reaction, i) => (
            <Cell
              key={reaction.emoji}
              reaction={reaction}
              hovered={hover === i}
              selected={same(reaction, selected)}
              onPress={() => pick(i)}
            />
          ))}
        </Animated.View>
      )}
    </View>
  );
}

/** One emoji in the bar: a button that grows and shows its name while hovered. */
function Cell({
  reaction,
  hovered,
  selected,
  onPress,
}: {
  reaction: Reaction;
  hovered: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useNiHiTheme();
  const t = useSpring(hovered ? 1 : 0, { spring: theme.bouncy });
  const grow = useAnimatedStyle(() => ({ transform: [{ translateY: -10 * t.value }, { scale: 1 + 0.45 * t.value }] }));
  const label = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, t.value)) }));
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={reaction.label}
      accessibilityState={{ selected }}
      radius={CELL / 2}
      scale={0.85}
    >
      <View style={styles.cell}>
        <Animated.View style={[styles.label, { backgroundColor: theme.onSurface }, label]} pointerEvents="none">
          <Text style={[styles.labelText, { color: theme.surface }]} numberOfLines={1}>
            {reaction.label}
          </Text>
        </Animated.View>
        <Animated.Text style={[styles.emoji, grow]}>{reaction.emoji}</Animated.Text>
      </View>
    </Pressable>
  );
}

/** The chosen reaction on the message's bottom corner, popping in. */
function Badge({ emoji, alignEnd }: { emoji: string; alignEnd: boolean }) {
  const theme = useNiHiTheme();
  const t = useSpring(1, { from: 0, spring: theme.bouncy });
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: t.value }] }));
  return (
    <Animated.View
      aria-hidden
      style={[
        styles.badge,
        { backgroundColor: theme.surface, borderColor: theme.line, shadowColor: theme.shadow },
        alignEnd ? { right: 12 } : { left: 12 },
        pop,
      ]}
    >
      <Text style={styles.badgeText}>{emoji}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'relative', zIndex: 10 },
  backdrop: { position: 'absolute', left: -2000, right: -2000, top: -2000, bottom: -2000 },
  bar: {
    position: 'absolute',
    flexDirection: 'row',
    padding: PAD,
    borderRadius: CELL / 2 + PAD,
    borderWidth: 1,
    shadowOpacity: 1,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  cell: { width: CELL, height: CELL, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 26, lineHeight: 30 },
  label: { position: 'absolute', top: -34, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  labelText: { fontSize: 12, lineHeight: 15, fontWeight: '600' },
  badge: {
    position: 'absolute',
    bottom: 0,
    height: 26,
    minWidth: 26,
    paddingHorizontal: 6,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  badgeText: { fontSize: 14, lineHeight: 16 },
});
