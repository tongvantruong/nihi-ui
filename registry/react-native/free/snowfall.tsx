// ---nihi
// title: Snowfall
// description: Snow that drifts down over any screen, with near flakes larger and faster than far ones.
// category: effects
// tags: snow, christmas, noel, winter, holiday, seasonal, particles, background
// use: A holiday theme, a winter sale or a greeting screen.
// avoid: The screen is for reading or work. Moving flakes pull the eye.
// a11y: Decoration only. It is hidden from screen readers and stands still with reduced motion.
// motion: Each flake falls at its own speed and sways in the wind, in layers of depth, computed on the UI thread.
// ---

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedProps,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Flakes are drawn in this many layers, from far to near, one path each. */
const LAYERS = 6;
/** Seconds the last flakes get to leave after snow stops. */
const LEAVE = 12;

interface Flake {
  /** Start position, as a share of the width and height. */
  x: number;
  y: number;
  /** 0 is far away, 1 is close. */
  depth: number;
  sway: number;
}

/** The same flakes on every run, from a small seeded generator. */
function makeFlakes(count: number): Flake[] {
  let seed = 7;
  const next = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    x: next(),
    y: next(),
    depth: next(),
    sway: next() * Math.PI * 2,
  }));
}

export interface SnowfallProps {
  /** The content underneath. */
  children: ReactNode;
  /** Number of flakes on screen. */
  flakes?: number;
  /** Sideways drift, from -1 (to the left) to 1 (to the right). */
  wind?: number;
  /** Color of the flakes. White shows on dark and photo backgrounds. */
  color?: string;
  /** Whether snow is falling. Turning it off lets the flakes on screen fall out of view. */
  falling?: boolean;
  /** Style of the outer view. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Lets snow fall over its children.
 *
 * ```tsx
 * <Snowfall style={{ flex: 1 }}>
 *   <GreetingScreen />
 * </Snowfall>
 * ```
 */
export function Snowfall({
  children,
  flakes = 90,
  wind = 0.3,
  color = '#FFFFFF',
  falling = true,
  style,
}: SnowfallProps) {
  const still = useReducedMotion();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const all = useMemo(() => makeFlakes(flakes), [flakes]);
  const seconds = useSharedValue(0);
  // NaN while falling, the time it stopped, or -Infinity when it never started.
  const stoppedAt = useSharedValue(falling ? NaN : -Infinity);
  const [resting, setResting] = useState(!falling);

  const frames = useFrameCallback((frame) => {
    const now = seconds.value + Math.min(0.1, (frame.timeSincePreviousFrame ?? 0) / 1000);
    // Let the last flakes leave, then rest.
    if (now - stoppedAt.value > LEAVE) {
      runOnJS(setResting)(true);
      return;
    }
    seconds.value = now;
  }, false);

  useEffect(() => {
    if (falling) {
      stoppedAt.value = NaN;
      setResting(false);
    } else if (Number.isNaN(stoppedAt.value)) {
      stoppedAt.value = seconds.value;
    }
  }, [falling, stoppedAt, seconds]);

  useEffect(() => {
    frames.setActive(!still && !resting);
    return () => frames.setActive(false);
  }, [still, resting, frames]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  return (
    <View style={style}>
      {children}
      <View
        style={[StyleSheet.absoluteFill, styles.layer]}
        onLayout={onLayout}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
      >
        {size.width > 0 && (
          <Svg width={size.width} height={size.height}>
            {Array.from({ length: LAYERS }, (_, layer) => (
              <Layer
                key={layer}
                layer={layer}
                flakes={all}
                seconds={seconds}
                stoppedAt={stoppedAt}
                wind={wind}
                color={color}
                width={size.width}
                height={size.height}
              />
            ))}
          </Svg>
        )}
      </View>
    </View>
  );
}

/** The flakes of one depth layer, as one path of circles. */
function Layer({
  layer,
  flakes,
  seconds,
  stoppedAt,
  wind,
  color,
  width,
  height,
}: {
  layer: number;
  flakes: Flake[];
  seconds: SharedValue<number>;
  stoppedAt: SharedValue<number>;
  wind: number;
  color: string;
  width: number;
  height: number;
}) {
  const mine = useMemo(
    () => flakes.filter((f) => Math.min(LAYERS - 1, Math.floor(f.depth * LAYERS)) === layer),
    [flakes, layer],
  );
  const animatedProps = useAnimatedProps(() => {
    const t = seconds.value;
    const stopped = stoppedAt.value;
    if (stopped === -Infinity) return { d: 'M0 0' };
    const span = height + 20;
    let d = '';
    for (const flake of mine) {
      const speed = 18 + 46 * flake.depth;
      const travel = flake.y * span + speed * t;
      // Once stopped, a flake that wrapped around after that stays gone.
      if (!Number.isNaN(stopped)) {
        const lap = Math.floor((flake.y * span + speed * stopped) / span);
        if (Math.floor(travel / span) > lap) continue;
      }
      const y = (travel % span) - 10;
      const drift = wind * 30 * (0.5 + flake.depth) * t;
      const across = width + 10;
      const raw = flake.x * width + drift + Math.sin(t * (0.6 + flake.depth) + flake.sway) * 12;
      const x = (((raw % across) + across) % across) - 5;
      const r = 0.8 + 2.6 * flake.depth;
      d += `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(r * 2).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-r * 2).toFixed(2)} 0`;
    }
    return { d: d || 'M0 0' };
  });
  const depth = (layer + 0.5) / LAYERS;
  // Near flakes are drawn softer in Flutter with a blur; here they are a little fainter instead.
  const opacity = (0.35 + 0.55 * depth) * (depth > 0.75 ? 0.85 : 1);
  return <AnimatedPath animatedProps={animatedProps} fill={color} fillOpacity={opacity} />;
}

const styles = StyleSheet.create({
  layer: { overflow: 'hidden', pointerEvents: 'none' },
});
