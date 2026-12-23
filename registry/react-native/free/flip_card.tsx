// ---nihi
// title: Flip Card
// description: A card with two sides that turns over with real depth and follows a sideways drag.
// category: cards
// tags: flip, card, flashcard, 3d, two sides, learn, reveal
// use: Flashcards, or a card with details on its back.
// avoid: People need both sides at the same time.
// keys: Enter or Space = Turns the card
// a11y: Only the visible side is read, and turning it is announced as an action.
// motion: Turns with a bouncy spring that keeps the speed of a flick.
// ---

import { useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

const SPRING = { mass: 1, stiffness: 160, damping: 17 };

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no ring. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

export interface FlipCardProps {
  /** Visible at first. */
  front: ReactNode;
  /** Visible after turning. */
  back: ReactNode;
  /** What a tap does, read by screen readers. */
  accessibilityHint?: string;
}

/**
 * A card that can be turned. Both sides should have the same size.
 *
 * ```tsx
 * <FlipCard front={<WordSide word="casa" />} back={<WordSide word="house" />} />
 * ```
 */
export function FlipCard({ front, back, accessibilityHint = 'Turn card' }: FlipCardProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  /** Half turns. Even numbers show the front. */
  const turn = useSharedValue(0);
  const width = useSharedValue(300);
  const target = useRef(0);
  const [showingBack, setShowingBack] = useState(false);
  const [focused, setFocused] = useState(false);

  const go = (to: number, velocity = 0) => {
    target.current = to;
    turn.value = still ? to : withSpring(to, { ...SPRING, velocity });
  };
  const flip = () => go(target.current + 1);

  // Only the side facing the viewer is in the tree for screen readers.
  useAnimatedReaction(
    () => {
      const half = ((turn.value % 2) + 2) % 2;
      return half > 0.5 && half < 1.5;
    },
    (isBack, was) => {
      if (isBack !== was) runOnJS(setShowingBack)(isBack);
    },
  );

  const pan = usePanGesture({
    activeOffsetX: [-6, 6],
    failOffsetY: [-12, 12],
    onUpdate: (event) => {
      'worklet';
      turn.value += (event.changeX / width.value) * 1.3;
    },
    onDeactivate: (event) => {
      'worklet';
      const v = event.velocityX / width.value;
      runOnJS(go)(Math.round(turn.value + v * 0.25), v);
    },
  });

  const face = useAnimatedStyle(() => {
    const half = ((turn.value % 2) + 2) % 2;
    const isBack = half > 0.5 && half < 1.5;
    const angle = (half - (isBack ? 1 : 0)) * Math.PI;
    return { transform: [{ perspective: 1 / 0.0012 }, { rotateY: `${angle}rad` }] };
  });
  const frontStyle = useAnimatedStyle(() => {
    const half = ((turn.value % 2) + 2) % 2;
    return { opacity: half > 0.5 && half < 1.5 ? 0 : 1 };
  });
  const backStyle = useAnimatedStyle(() => {
    const half = ((turn.value % 2) + 2) % 2;
    return { opacity: half > 0.5 && half < 1.5 ? 1 : 0 };
  });

  return (
    <Pressable
      onPress={flip}
      onFocus={(event) => setFocused(keyboardFocus(event))}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      onLayout={(event) => {
        width.value = Math.max(1, event.nativeEvent.layout.width);
      }}
      style={styles.hug}
    >
      <GestureDetector gesture={pan}>
        <Animated.View style={face}>
          <Animated.View
            style={frontStyle}
            importantForAccessibility={showingBack ? 'no-hide-descendants' : 'auto'}
            accessibilityElementsHidden={showingBack}
          >
            {front}
          </Animated.View>
          <Animated.View
            style={[StyleSheet.absoluteFill, backStyle]}
            pointerEvents={showingBack ? 'auto' : 'none'}
            importantForAccessibility={showingBack ? 'auto' : 'no-hide-descendants'}
            accessibilityElementsHidden={!showingBack}
          >
            {back}
          </Animated.View>
          {focused && (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { borderRadius: theme.radiusLarge, borderWidth: 2, borderColor: theme.onSurface },
              ]}
            />
          )}
        </Animated.View>
      </GestureDetector>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hug: { alignSelf: 'center', outlineWidth: 0 },
});
