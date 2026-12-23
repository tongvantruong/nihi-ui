// ---nihi
// title: Tilt Card
// description: A card that leans toward the finger or cursor, with a glare that moves across it.
// category: cards
// tags: tilt, 3d, card, parallax, glare, hover, product
// use: One hero card, such as a ticket, badge or product.
// avoid: The card scrolls in a long list.
// a11y: Decoration only. Reduced motion keeps the card flat.
// motion: Two springs, one per axis, bring it back to flat when released.
// ---

import { useId, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

const SPRING = { mass: 1, stiffness: 150, damping: 13 };

export interface TiltCardProps {
  /** The card. */
  children: ReactNode;
  /** Largest angle in radians. */
  maxTilt?: number;
  /** Corner radius of the glare. Defaults to the theme's radiusLarge. */
  radius?: number;
}

/**
 * Tilts its children in perspective toward the finger or cursor.
 *
 * ```tsx
 * <TiltCard>
 *   <TicketCard />
 * </TiltCard>
 * ```
 */
export function TiltCard({ children, maxTilt = 0.22, radius }: TiltCardProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  // From -1 to 1 on each axis.
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const width = useSharedValue(1);
  const height = useSharedValue(1);
  // A gradient id of its own, so several cards on one web page don't share one.
  const id = `glare${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const follow = (px: number, py: number) => {
    'worklet';
    if (still) return;
    x.value = withSpring(Math.min(1, Math.max(-1, (px / width.value) * 2 - 1)), SPRING);
    y.value = withSpring(Math.min(1, Math.max(-1, (py / height.value) * 2 - 1)), SPRING);
  };
  const rest = () => {
    'worklet';
    x.value = withSpring(0, SPRING);
    y.value = withSpring(0, SPRING);
  };

  const hover = useHoverGesture({
    onUpdate: (event) => {
      'worklet';
      follow(event.x, event.y);
    },
    onFinalize: () => {
      'worklet';
      rest();
    },
  });
  // Claims nothing from scroll views around it until it really moves.
  const touch = usePanGesture({
    minDistance: 0,
    shouldCancelWhenOutside: false,
    onBegin: (event) => {
      'worklet';
      follow(event.x, event.y);
    },
    onUpdate: (event) => {
      'worklet';
      follow(event.x, event.y);
    },
    onFinalize: () => {
      'worklet';
      rest();
    },
  });
  const gesture = useSimultaneousGestures(hover, touch);

  const lean = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1 / 0.0014 },
      { rotateX: `${-y.value * maxTilt}rad` },
      { rotateY: `${x.value * maxTilt}rad` },
    ],
  }));
  // The glare sits opposite the lean, brighter the further it leans.
  const glare = useAnimatedStyle(() => {
    const size = Math.min(width.value, height.value) * 1.1 * 2;
    return {
      width: size,
      height: size,
      left: ((1 - x.value) / 2) * width.value - size / 2,
      top: ((1 - y.value) / 2) * height.value - size / 2,
      opacity: Math.min(0.3, Math.max(0, (Math.abs(x.value) + Math.abs(y.value)) * 0.2)),
    };
  });

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[styles.hug, lean]}
        onLayout={(event) => {
          width.value = Math.max(1, event.nativeEvent.layout.width);
          height.value = Math.max(1, event.nativeEvent.layout.height);
        }}
      >
        {children}
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: radius ?? theme.radiusLarge }]}
        >
          <Animated.View style={[styles.glare, glare]}>
            <Svg width="100%" height="100%">
              <Defs>
                <RadialGradient id={id} cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity={1} />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect width="100%" height="100%" fill={`url(#${id})`} />
            </Svg>
          </Animated.View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  hug: { alignSelf: 'center' },
  clip: { overflow: 'hidden' },
  glare: { position: 'absolute' },
});
