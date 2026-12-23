// ---nihi
// title: Heart Burst
// description: Double-tap anywhere on a post to like it, and a heart pops up under your finger, tilts and floats away.
// category: effects
// tags: like, double tap, heart, social, video, feed, reaction, tiktok, instagram
// use: Photo and video feeds where liking should not need aiming at a button.
// avoid: Double-tapping already means something on the content, such as zooming a photo.
// a11y: Pair it with a visible like button. Screen readers use that button, since double-tap is theirs.
// motion: Each heart springs up past full size, settles with a tilt, then rises and fades.
// ---

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

/** Material's filled favorite icon, on a 24 point grid. */
const HEART =
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';

/** Flutter's Curves.easeOutBack. */
const easeOutBack = Easing.bezierFn(0.175, 0.885, 0.32, 1.275);

interface Heart {
  id: number;
  x: number;
  y: number;
  tilt: number;
}

export interface HeartBurstProps {
  /** The post. */
  children: ReactNode;
  /** Called on every double tap. Liking twice should keep it liked. */
  onLike: () => void;
  /** Size of the heart. */
  size?: number;
  /** The heart's gradient, from top to bottom. */
  colors?: string[];
  /** Style of the outer view. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Shows a heart where its children are double-tapped, and calls `onLike`.
 *
 * ```tsx
 * <HeartBurst onLike={() => setLiked(true)}>
 *   <VideoPost post={post} />
 * </HeartBurst>
 * ```
 */
export function HeartBurst({ children, onLike, size = 96, colors = DEFAULT_COLORS, style }: HeartBurstProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const [hearts, setHearts] = useState<Heart[]>([]);
  const next = useRef(0);

  const burst = (x: number, y: number) => {
    onLike();
    if (theme.haptics && Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (still) return;
    const heart = {
      id: next.current++,
      x,
      y,
      tilt: (Math.random() - 0.5) * 0.6,
    };
    setHearts((all) => [...all, heart]);
  };
  const remove = (id: number) => setHearts((all) => all.filter((heart) => heart.id !== id));

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    runOnJS: true,
    onActivate: (e) => burst(e.x, e.y),
  });

  return (
    <GestureDetector gesture={doubleTap}>
      <View style={style}>
        {children}
        {hearts.map((heart) => (
          <FloatingHeart key={heart.id} heart={heart} size={size} colors={colors} onDone={remove} />
        ))}
      </View>
    </GestureDetector>
  );
}

const DEFAULT_COLORS = ['#FF3B5C', '#FF7A45'];

function FloatingHeart({
  heart,
  size,
  colors,
  onDone,
}: {
  heart: Heart;
  size: number;
  colors: string[];
  onDone: (id: number) => void;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withTiming(1, { duration: 1100, easing: Easing.linear }, (finished) => {
      if (finished) runOnJS(onDone)(heart.id);
    });
    // Runs once: each heart plays its own timeline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animated = useAnimatedStyle(() => {
    const p = t.value;
    // Pop past full size, settle, then drift up and fade.
    const pop = p < 0.25 ? easeOutBack(p / 0.25) * 1.15 : p < 0.4 ? 1.15 - 0.15 * ((p - 0.25) / 0.15) : 1;
    const leave = Math.min(1, Math.max(0, (p - 0.55) / 0.45));
    return {
      opacity: 1 - leave,
      transform: [
        { translateY: -leave * size * 0.9 },
        { rotate: `${heart.tilt}rad` },
        { scale: pop * (1 + leave * 0.3) },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.heart,
        {
          left: heart.x - size / 2,
          top: heart.y - size / 2,
          width: size,
          height: size,
        },
        animated,
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      <Svg width={size} height={size} viewBox="0 0 24 24" style={styles.shadow}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="24" gradientUnits="userSpaceOnUse">
            {colors.map((color, i) => (
              <Stop key={i} offset={colors.length > 1 ? i / (colors.length - 1) : 0} stopColor={color} />
            ))}
          </LinearGradient>
        </Defs>
        <Path d={HEART} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  heart: { position: 'absolute', pointerEvents: 'none' },
  shadow: { filter: 'drop-shadow(0px 0px 8px rgba(0, 0, 0, 0.33))' },
});
