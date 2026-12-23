// ---nihi
// title: Like Button
// description: A heart that fills with a bounce and a burst of dots, next to a count that rolls.
// category: buttons
// tags: like, heart, favorite, reaction, social, burst, count
// use: A light reaction on a post, photo or product.
// avoid: Liking has consequences, such as sending a message to someone.
// keys: Enter or Space = Likes or unlikes
// motion: The heart overshoots while eight dots fly out. Reduced motion only changes the fill.
// ---

import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

const HEART =
  'M13.35 20.13c-.76.69-1.93.69-2.69-.01l-.11-.1C5.3 15.27 1.87 12.16 2 8.28c.06-1.7.93-3.33 2.34-4.29 2.64-1.8 5.9-.96 7.66 1.1 1.76-2.06 5.02-2.91 7.66-1.1 1.41.96 2.28 2.59 2.34 4.29.14 3.88-3.3 6.99-8.55 11.76l-.1.09z';
const HEART_OUTLINE =
  'M19.66 3.99c-2.64-1.8-5.9-.96-7.66 1.1-1.76-2.06-5.02-2.91-7.66-1.1-1.4.96-2.28 2.58-2.34 4.29-.14 3.88 3.3 6.99 8.55 11.76l.1.09c.76.69 1.93.69 2.69-.01l.11-.1c5.25-4.76 8.68-7.87 8.55-11.75-.06-1.7-.94-3.32-2.34-4.28zM12.1 18.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z';

export interface LikeButtonProps {
  /** Whether the heart is filled. */
  liked: boolean;
  /** Called with the requested value. Leave it out to disable the button. */
  onValueChange?: (liked: boolean) => void;
  /** Shown next to the heart. It should already include this like. */
  count?: number;
  /** What the heart means, read by screen readers. */
  accessibilityLabel?: string;
  /** Color of the filled heart. Defaults to the theme's danger. */
  color?: string;
  /** Heart size. */
  size?: number;
}

/**
 * A heart toggle with an optional count.
 *
 * ```tsx
 * <LikeButton liked={post.liked} count={post.likes} onValueChange={(liked) => toggleLike(post, liked)} />
 * ```
 */
export function LikeButton({
  liked,
  onValueChange,
  count,
  accessibilityLabel = 'Like',
  color,
  size = 28,
}: LikeButtonProps) {
  const theme = useNiHiTheme();
  const fill = color ?? theme.danger;
  const t = useSpring(liked ? 1 : 0, { spring: theme.bouncy });

  const outline = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.max(0, t.value)) }));
  const heart = useAnimatedStyle(() => ({ transform: [{ scale: Math.max(0, t.value) }] }));

  return (
    <Pressable
      onPress={onValueChange ? () => onValueChange(!liked) : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={count?.toString()}
      accessibilityRole="togglebutton"
      accessibilityState={{ checked: liked }}
      radius={24}
      scale={0.85}
      haptics
    >
      <View style={styles.row}>
        <View style={{ width: size, height: size }}>
          {Array.from({ length: 8 }, (_, i) => (
            <Dot key={i} index={i} t={t} liked={liked} size={size} color={fill} />
          ))}
          <Animated.View style={[StyleSheet.absoluteFill, outline]}>
            <Svg width={size} height={size} viewBox="0 0 24 24">
              <Path fill={theme.onSurface} d={HEART_OUTLINE} />
            </Svg>
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, heart]}>
            <Svg width={size} height={size} viewBox="0 0 24 24">
              <Path fill={fill} d={HEART} />
            </Svg>
          </Animated.View>
        </View>
        {count != null && <RollingCount count={count} color={theme.onSurface} />}
      </View>
    </Pressable>
  );
}

/** One dot of the burst, flying out from the middle while the heart fills. */
function Dot({
  index,
  t,
  liked,
  size,
  color,
}: {
  index: number;
  t: SharedValue<number>;
  liked: boolean;
  size: number;
  color: string;
}) {
  const radius = index % 2 === 0 ? 3 : 2;
  const angle = (index * Math.PI) / 4 + 0.4;
  const style = useAnimatedStyle(() => {
    const progress = Math.min(1, Math.max(0, t.value));
    const distance = size * (0.35 + 0.65 * progress);
    return {
      opacity: liked && t.value < 1 ? 1 - progress : 0,
      transform: [{ translateX: Math.cos(angle) * distance }, { translateY: Math.sin(angle) * distance }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.dot,
        {
          left: size / 2 - radius,
          top: size / 2 - radius,
          width: radius * 2,
          height: radius * 2,
          borderRadius: radius,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

/** The count, rolling up into place when it changes, like AnimatedSwitcher. */
function RollingCount({ count, color }: { count: number; color: string }) {
  const still = useReducedMotion();
  const [previous, setPrevious] = useState<number | null>(null);
  const last = useRef(count);
  const t = useSharedValue(1);

  useEffect(() => {
    if (last.current === count) return;
    setPrevious(last.current);
    last.current = count;
    t.value = 0;
    t.value = still ? 1 : withTiming(1, { duration: 220 });
  }, [count, still, t]);

  const shift = LINE * 0.6;
  const incoming = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ translateY: (1 - t.value) * shift }] }));
  const outgoing = useAnimatedStyle(() => ({ opacity: 1 - t.value, transform: [{ translateY: t.value * shift }] }));
  const text = [styles.count, { color }];

  return (
    <View>
      {previous != null && (
        <Animated.Text style={[text, styles.outgoing, outgoing]} aria-hidden>
          {previous}
        </Animated.Text>
      )}
      <Animated.Text style={[text, incoming]}>{count}</Animated.Text>
    </View>
  );
}

const LINE = 20;

const styles = StyleSheet.create({
  // Without a count the heart is narrower than the 48 point target.
  row: {
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: { position: 'absolute' },
  count: { fontSize: 16, lineHeight: LINE, fontWeight: '500', fontVariant: ['tabular-nums'] },
  outgoing: { position: 'absolute', left: 0, top: 0 },
});
