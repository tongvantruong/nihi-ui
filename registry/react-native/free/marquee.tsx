// ---nihi
// title: Marquee
// description: An endless row that glides sideways, can be dragged and thrown, and stops while touched.
// category: effects
// tags: marquee, ticker, logos, scroll, loop, carousel, song title
// use: Logos, partner names or a song title that doesn't fit.
// avoid: People need to read or tap every item.
// a11y: Items are read once. Reduced motion shows a normal scrolling row.
// motion: Runs at a constant speed on the UI thread and takes over the speed of a throw.
// ---

import { Children, useEffect, useState, type ReactNode } from 'react';
import {
  I18nManager,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';

export interface MarqueeProps {
  /** The items of one round. */
  children: ReactNode;
  /** Points per second. Negative runs backward. */
  speed?: number;
  /** Space between items. */
  spacing?: number;
  /** Style of the outer view. */
  style?: StyleProp<ViewStyle>;
}

/**
 * A row that repeats forever.
 *
 * ```tsx
 * <Marquee>
 *   {partners.map((name) => <Text key={name}>{name}</Text>)}
 * </Marquee>
 * ```
 */
export function Marquee({ children, speed = 40, spacing = 32, style }: MarqueeProps) {
  const still = useReducedMotion();
  const sign = I18nManager.isRTL ? 1 : -1;
  const [width, setWidth] = useState(0);
  const [round, setRound] = useState(0);
  const shift = useSharedValue(0);
  const velocity = useSharedValue(speed);
  const target = useSharedValue(speed);
  const held = useSharedValue(false);
  const hovered = useSharedValue(false);

  const items = Children.toArray(children).map((child, i) => (
    <View key={i} style={{ marginEnd: spacing }}>
      {child}
    </View>
  ));

  useEffect(() => {
    target.value = speed;
  }, [speed, target]);

  const frames = useFrameCallback((frame) => {
    const seconds = (frame.timeSincePreviousFrame ?? 0) / 1000;
    if (held.value || hovered.value || seconds > 0.2) return;
    // A thrown row eases back to its own speed.
    velocity.value += (target.value - velocity.value) * Math.min(1, Math.max(0, seconds * 2.2));
    shift.value += velocity.value * seconds;
  }, false);

  useEffect(() => {
    frames.setActive(!still);
    return () => frames.setActive(false);
  }, [still, frames]);

  const pan = usePanGesture({
    activeOffsetX: [-4, 4],
    onBegin: () => {
      'worklet';
      held.value = true;
    },
    onUpdate: (e) => {
      'worklet';
      shift.value += e.changeX * sign;
    },
    onDeactivate: (e) => {
      'worklet';
      velocity.value = Math.min(1600, Math.max(-1600, e.velocityX * sign));
    },
    onFinalize: () => {
      'worklet';
      held.value = false;
    },
  });
  const hover = useHoverGesture({
    onBegin: () => {
      'worklet';
      hovered.value = true;
    },
    onFinalize: () => {
      'worklet';
      hovered.value = false;
    },
  });
  const gesture = useSimultaneousGestures(pan, hover);

  const slide = useAnimatedStyle(() => {
    if (round <= 0) return { transform: [{ translateX: 0 }] };
    const from = ((shift.value % round) + round) % round;
    return { transform: [{ translateX: sign === -1 ? -from : from }] };
  }, [round, sign]);

  if (still) {
    return (
      <ScrollView horizontal style={style} showsHorizontalScrollIndicator={false}>
        {items}
      </ScrollView>
    );
  }

  // Enough copies of the round to cover the width while it slides by one round.
  const copies = round > 0 ? Math.ceil(width / round) + 1 : 1;
  return (
    <GestureDetector gesture={gesture}>
      <View style={[styles.clip, style]} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        <Animated.View style={[styles.row, slide]}>
          {Array.from({ length: copies }, (_, copy) => (
            <View
              key={copy}
              style={styles.round}
              onLayout={copy === 0 ? (e: LayoutChangeEvent) => setRound(e.nativeEvent.layout.width) : undefined}
              // The copies are pictures of the same row: read and touched once.
              importantForAccessibility={copy === 0 ? 'auto' : 'no-hide-descendants'}
              accessibilityElementsHidden={copy > 0}
              aria-hidden={copy > 0}
            >
              {items}
            </View>
          ))}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignSelf: 'flex-start' },
  round: { flexDirection: 'row', alignItems: 'center' },
});
