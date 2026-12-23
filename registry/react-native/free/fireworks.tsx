// ---nihi
// title: Fireworks
// description: Rockets that climb, burst into sparks and fall away under gravity, fired on demand or on their own.
// category: effects
// tags: fireworks, new year, tet, celebrate, countdown, party, particles, holiday
// use: A New Year countdown, a Tết greeting or a big win.
// avoid: The moment happens every day.
// a11y: Decoration only. It is hidden from screen readers and skipped with reduced motion.
// motion: Sparks slow down in the air, fall, twinkle and fade, all computed on the UI thread.
// ---

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  interpolateColor,
  runOnJS,
  useAnimatedProps,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const CLIMB = 0.9;
const LIFE = CLIMB + 2.2;
const SPARKS = 72;
/** Sparks are grouped by brightness into this many paths per color. */
const LEVELS = 5;
/** Paths per color: the rocket trail, then flash, glow and core for each level. */
const PER_COLOR = 1 + LEVELS * 3;

/**
 * Launches rockets in the Fireworks it is attached to. Keep one per layer,
 * for example with `useState(() => new FireworksController())`.
 */
export class FireworksController {
  private listeners = new Set<() => void>();

  /** Launches one rocket. */
  launch = () => {
    this.listeners.forEach((listener) => listener());
  };

  /** Used by Fireworks. Returns a function that unsubscribes. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

interface Burst {
  /** Seconds since the layer started. */
  start: number;
  /** Where it bursts, as shares of the width and height. */
  x: number;
  peak: number;
  color: number;
  accent: number;
  angles: number[];
  speeds: number[];
  twinkles: number[];
}

export interface FireworksProps {
  /** The content underneath. */
  children: ReactNode;
  /** Launches rockets when asked. */
  controller?: FireworksController;
  /** Whether rockets keep going up on their own, about one a second. */
  autoLaunch?: boolean;
  /** Spark colors. Each burst takes one, with a little of another. */
  colors?: string[];
  /** Style of the outer view. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Draws fireworks over its children.
 *
 * ```tsx
 * <Fireworks autoLaunch style={{ flex: 1 }}>
 *   <NewYearScreen />
 * </Fireworks>
 * ```
 */
export function Fireworks({
  children,
  controller,
  autoLaunch = false,
  colors = DEFAULT_COLORS,
  style,
}: FireworksProps) {
  const still = useReducedMotion();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const seconds = useSharedValue(0);
  const bursts = useSharedValue<Burst[]>([]);
  const launches = useSharedValue(0);
  const nextAuto = useSharedValue(0.2);
  const auto = useSharedValue(autoLaunch);
  const count = colors.length;
  const [running, setRunning] = useState(false);

  const frames = useFrameCallback((frame) => {
    const now = seconds.value + Math.min(0.1, (frame.timeSincePreviousFrame ?? 0) / 1000);
    const spawn = (): Burst => {
      const angles: number[] = [];
      const speeds: number[] = [];
      const twinkles: number[] = [];
      for (let i = 0; i < SPARKS; i++) {
        angles.push((i / SPARKS) * Math.PI * 2 + Math.random() * 0.1);
        speeds.push(90 + Math.random() * 80);
        twinkles.push(Math.random() * 20);
      }
      return {
        start: now,
        x: 0.15 + Math.random() * 0.7,
        peak: 0.15 + Math.random() * 0.3,
        color: Math.floor(Math.random() * count),
        accent: Math.floor(Math.random() * count),
        angles,
        speeds,
        twinkles,
      };
    };
    let list = bursts.value.filter((burst) => now - burst.start <= LIFE);
    for (; launches.value > 0; launches.value -= 1) list.push(spawn());
    if (auto.value && now >= nextAuto.value) {
      list.push(spawn());
      nextAuto.value = now + 0.6 + Math.random() * 0.8;
    }
    if (list.length !== bursts.value.length || list.some((b, i) => b !== bursts.value[i])) bursts.value = list;
    seconds.value = now;
    if (list.length === 0 && !auto.value) runOnJS(setRunning)(false);
  }, false);

  useEffect(() => {
    auto.value = autoLaunch;
    if (autoLaunch) nextAuto.value = seconds.value + 0.2;
  }, [autoLaunch, auto, nextAuto, seconds]);

  useEffect(() => {
    if (!controller) return;
    return controller.subscribe(() => {
      if (still || count === 0) return;
      launches.value += 1;
      setRunning(true);
    });
  }, [controller, still, count, launches]);

  useEffect(() => {
    if (still) bursts.value = [];
    frames.setActive(!still && (autoLaunch || running));
    return () => frames.setActive(false);
  }, [still, autoLaunch, running, frames, bursts]);

  // Core sparks are a third of the way to white.
  const cores = useMemo(() => colors.map((color) => interpolateColor(0.35, [0, 1], [color, '#FFFFFF'])), [colors]);

  const paths = useDerivedValue(() => {
    const out: string[] = [];
    for (let i = 0; i < count * PER_COLOR + 1; i++) out.push('');
    const { width, height } = size;
    if (width === 0 || count === 0) return out;
    const now = seconds.value;
    const circle = (x: number, y: number, r: number) =>
      `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
    const slot = (color: number, kind: number, alpha: number) =>
      color * PER_COLOR + 1 + kind * LEVELS + Math.min(LEVELS - 1, Math.max(0, Math.round(alpha * LEVELS) - 1));
    const heads = count * PER_COLOR;
    for (const burst of bursts.value) {
      const age = now - burst.start;
      const topX = burst.x * width;
      const topY = burst.peak * height;
      const main = burst.color % count;
      const accent = burst.accent % count;
      if (age < CLIMB) {
        // The rocket slows as it climbs.
        const t = 1 - Math.pow(1 - age / CLIMB, 3);
        const tail = Math.max(0, t - 0.08);
        const fromX = topX + 20;
        const fromY = height + 10;
        const atX = fromX + (topX - fromX) * t;
        const atY = fromY + (topY - fromY) * t;
        out[main * PER_COLOR] +=
          `M${(fromX + (topX - fromX) * tail).toFixed(1)} ${(fromY + (topY - fromY) * tail).toFixed(1)}L${atX.toFixed(1)} ${atY.toFixed(1)}`;
        out[heads] += circle(atX, atY, 2);
        continue;
      }
      const t = age - CLIMB;
      const fade = Math.min(1, Math.max(0, 1 - t / (LIFE - CLIMB)));
      // Air slows the sparks while gravity pulls them down.
      const drag = 1.8;
      const out1 = (1 - Math.exp(-drag * t)) / drag;
      const fall = 38 * t * t;
      if (t < 0.18) {
        const flash = 1 - t / 0.18;
        out[slot(main, 0, flash)] += circle(topX, topY, Math.max(0.1, 50 * (t / 0.18)));
      }
      for (let i = 0; i < SPARKS; i++) {
        const reach = burst.speeds[i] * out1 * 1.8;
        const x = topX + Math.cos(burst.angles[i]) * reach;
        const y = topY + Math.sin(burst.angles[i]) * reach + fall;
        const alpha = fade * (0.65 + 0.35 * Math.sin(t * 18 + burst.twinkles[i]));
        if (alpha < 0.05) continue;
        const color = i % 5 === 0 ? accent : main;
        out[slot(color, 1, alpha)] += circle(x, y, 5);
        out[slot(color, 2, alpha)] += circle(x, y, 2.1);
      }
    }
    return out;
  });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  const layers: ReactNode[] = [];
  colors.forEach((color, c) => {
    const base = c * PER_COLOR;
    layers.push(<Shape key={`t${c}`} paths={paths} index={base} stroke={color} strokeOpacity={0.7} strokeWidth={2} />);
    for (let level = 0; level < LEVELS; level++) {
      const alpha = (level + 1) / LEVELS;
      layers.push(
        <Shape key={`f${c}-${level}`} paths={paths} index={base + 1 + level} fill={color} fillOpacity={0.3 * alpha} />,
        <Shape
          key={`g${c}-${level}`}
          paths={paths}
          index={base + 1 + LEVELS + level}
          fill={color}
          fillOpacity={0.3 * alpha}
        />,
        <Shape
          key={`c${c}-${level}`}
          paths={paths}
          index={base + 1 + LEVELS * 2 + level}
          fill={cores[c]}
          fillOpacity={alpha}
        />,
      );
    }
  });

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
            {layers}
            <Shape paths={paths} index={colors.length * PER_COLOR} fill="#FFFFFF" />
          </Svg>
        )}
      </View>
    </View>
  );
}

const DEFAULT_COLORS = ['#FFD34E', '#FF4D4D', '#FF8A3D', '#FFF1C1', '#6FE3FF'];

/** One path of the derived set, redrawn on the UI thread. */
function Shape({
  paths,
  index,
  fill = 'none',
  fillOpacity,
  stroke,
  strokeOpacity,
  strokeWidth,
}: {
  paths: SharedValue<string[]>;
  index: number;
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeOpacity?: number;
  strokeWidth?: number;
}) {
  const animatedProps = useAnimatedProps(() => ({
    d: paths.value[index] || 'M0 0',
  }));
  return (
    <AnimatedPath
      animatedProps={animatedProps}
      fill={fill}
      fillOpacity={fillOpacity}
      stroke={stroke}
      strokeOpacity={strokeOpacity}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  );
}

const styles = StyleSheet.create({
  layer: { overflow: 'hidden', pointerEvents: 'none' },
});
