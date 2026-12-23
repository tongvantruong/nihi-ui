// ---nihi
// title: Skeleton
// description: Placeholder shapes with one shared band of light that sweeps across all of them together.
// category: display
// tags: skeleton, shimmer, loading, placeholder, content loader
// use: Content whose layout is known takes longer than a moment to load.
// avoid: Loading takes less than about 300 milliseconds. Show nothing instead.
// a11y: The whole group is read once as "Loading".
// motion: The light moves across the group in 1.6 seconds. Reduced motion shows still shapes.
// ---

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

/** #RRGGBB at an opacity. */
function withAlpha(hex: string, alpha: number): string {
  const channel = (i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgba(${channel(0)}, ${channel(1)}, ${channel(2)}, ${alpha})`;
}

interface Group {
  ref: RefObject<ComponentRef<typeof View> | null>;
  size: { width: number; height: number };
  sweep: SharedValue<number>;
  moving: boolean;
}

const SkeletonContext = createContext<Group | null>(null);

export interface SkeletonProps {
  /** A layout made of SkeletonBoxes. */
  children: ReactNode;
  /** Read by screen readers. */
  accessibilityLabel?: string;
}

/**
 * Sweeps light over the SkeletonBoxes inside it.
 *
 * ```tsx
 * <Skeleton>
 *   <View style={{ flexDirection: 'row', gap: 12 }}>
 *     <SkeletonBox circle={48} />
 *     <View style={{ flex: 1 }}>
 *       <SkeletonBox height={16} />
 *     </View>
 *   </View>
 * </Skeleton>
 * ```
 */
export function Skeleton({ children, accessibilityLabel = 'Loading' }: SkeletonProps) {
  const still = useReducedMotion();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const sweep = useSharedValue(0);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (still) return;
    sweep.value = 0;
    sweep.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.linear }), -1);
    return () => cancelAnimation(sweep);
  }, [still]);

  return (
    <View
      ref={ref}
      accessible
      accessibilityLabel={accessibilityLabel}
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
    >
      <SkeletonContext.Provider value={{ ref, size, sweep, moving: !still }}>{children}</SkeletonContext.Provider>
    </View>
  );
}

export interface SkeletonBoxProps {
  /** Width of the box. It fills the width when left out. */
  width?: DimensionValue;
  /** Height of the box. */
  height?: number;
  /** Corner radius. */
  radius?: number;
  /** Makes a circle this wide, for an avatar, in place of width, height and radius. */
  circle?: number;
}

/** One placeholder shape inside a Skeleton. */
export function SkeletonBox({ width, height = 14, radius = 7, circle }: SkeletonBoxProps) {
  const theme = useNiHiTheme();
  const group = useContext(SkeletonContext);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [offset, setOffset] = useState<{ x: number; y: number } | null>(null);
  const base = withAlpha(theme.onSurface, 0.09);
  const light = withAlpha(theme.onSurface, 0.19);
  const W = group?.size.width ?? 0;
  const H = group?.size.height ?? 0;

  // Where this box sits in the group, so every box shows its own part of one band.
  const measure = () => {
    const parent = group?.ref.current;
    if (!parent || !ref.current) return;
    ref.current.measureLayout(parent, (x, y) => setOffset({ x, y }));
  };
  useEffect(measure, [W, H]);

  const sweep = group?.sweep;
  const band = useAnimatedStyle(() => ({
    // The gradient runs from Alignment(x - 0.8, -0.3) to (x + 0.8, 0.3), x = sweep * 4 - 2.
    transform: [{ translateX: ((sweep?.value ?? 0) * 4 - 2) * (W / 2) }],
  }));

  const size =
    circle != null
      ? { width: circle, height: circle, borderRadius: circle / 2 }
      : { width, height, borderRadius: radius };
  const moving = group?.moving && offset != null && W > 0;

  return (
    <View ref={ref} onLayout={measure} style={[styles.box, size, { backgroundColor: moving ? undefined : base }]}>
      {moving && (
        <Animated.View style={[styles.band, { left: -offset.x - W, top: -offset.y, width: W * 3, height: H }, band]}>
          <Svg width={W * 3} height={H}>
            <Defs>
              <LinearGradient
                id={`sweep${id}`}
                gradientUnits="userSpaceOnUse"
                x1={W + W * 0.1}
                y1={H * 0.35}
                x2={W + W * 0.9}
                y2={H * 0.65}
              >
                <Stop offset={0} stopColor={base} />
                <Stop offset={0.5} stopColor={light} />
                <Stop offset={1} stopColor={base} />
              </LinearGradient>
            </Defs>
            <Rect width={W * 3} height={H} fill={`url(#sweep${id})`} />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden' },
  band: { position: 'absolute' },
});
