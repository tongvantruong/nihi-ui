// ---nihi
// title: Confetti
// description: A burst of paper that tumbles, slows down in the air and falls out of view.
// category: effects
// tags: confetti, celebrate, party, success, particles, win, goal
// use: A rare moment worth celebrating, such as a finished goal.
// avoid: The moment happens every day.
// a11y: Decoration only. It is hidden from screen readers and skipped with reduced motion.
// motion: 90 pieces with their own speed, spin and drag, computed on the UI thread and drawn as one path per color.
// ---

import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const SECONDS = 3.2;

/**
 * Fires the Confetti it is attached to. Keep one per layer, for example with
 * `useState(() => new ConfettiController())`.
 */
export class ConfettiController {
  private listeners = new Set<() => void>();

  /** Throws one burst. */
  fire = () => {
    this.listeners.forEach((listener) => listener());
  };

  /** Used by Confetti. Returns a function that unsubscribes. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

interface Piece {
  angle: number;
  speed: number;
  spin: number;
  flip: number;
  size: number;
  color: number;
}

export interface ConfettiProps {
  /** Fires the bursts. */
  controller: ConfettiController;
  /** The content underneath. */
  children: ReactNode;
  /** Pieces per burst. */
  pieces?: number;
  /** Where bursts start, from -1 to 1 on each axis, like Flutter's Alignment. Defaults to { x: 0, y: 0.4 }. */
  origin?: { x: number; y: number };
  /** Paper colors. Defaults to the theme's series. */
  colors?: string[];
  /** Style of the outer view, for example flex: 1 to fill the screen. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Draws confetti over its children.
 *
 * ```tsx
 * const [confetti] = useState(() => new ConfettiController());
 *
 * <Confetti controller={confetti}>
 *   <ResultScreen />
 * </Confetti>
 * // Later: confetti.fire();
 * ```
 */
export function Confetti({ controller, children, pieces = 90, origin = DEFAULT_ORIGIN, colors, style }: ConfettiProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const palette = colors ?? theme.series;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const progress = useSharedValue(0);
  const burst = useSharedValue<Piece[]>([]);

  useEffect(
    () =>
      controller.subscribe(() => {
        if (still) return;
        burst.value = Array.from({ length: pieces }, () => ({
          angle: -Math.PI / 2 + (Math.random() - 0.5) * 1.9,
          speed: 420 + Math.random() * 620,
          spin: (Math.random() - 0.5) * 16,
          flip: 4 + Math.random() * 9,
          size: 6 + Math.random() * 6,
          color: Math.floor(Math.random() * palette.length),
        }));
        cancelAnimation(progress);
        progress.value = 0;
        progress.value = withTiming(1, {
          duration: SECONDS * 1000,
          easing: Easing.linear,
        });
      }),
    [controller, still, pieces, palette.length, burst, progress],
  );

  useEffect(() => () => cancelAnimation(progress), [progress]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  const startX = ((origin.x + 1) / 2) * size.width;
  const startY = ((origin.y + 1) / 2) * size.height;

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
            {palette.map((color, i) => (
              <Paper key={i} index={i} color={color} burst={burst} progress={progress} x={startX} y={startY} />
            ))}
          </Svg>
        )}
      </View>
    </View>
  );
}

const DEFAULT_ORIGIN = { x: 0, y: 0.4 };

/** Every piece of one color, as one path rebuilt on the UI thread each frame. */
function Paper({
  index,
  color,
  burst,
  progress,
  x,
  y,
}: {
  index: number;
  color: string;
  burst: SharedValue<Piece[]>;
  progress: SharedValue<number>;
  x: number;
  y: number;
}) {
  const animatedProps = useAnimatedProps(() => {
    const p = progress.value;
    if (p <= 0 || p >= 1) return { d: 'M0 0', fillOpacity: 0 };
    const seconds = p * SECONDS;
    // Air slows the throw, while falling speed levels off.
    const drag = 2.4;
    const travelled = (1 - Math.exp(-drag * seconds)) / drag;
    const fall = 170 * seconds + 60 * seconds * seconds - 170 * travelled;
    let d = '';
    for (const piece of burst.value) {
      if (piece.color !== index) continue;
      const sway = Math.sin(seconds * 3 + piece.flip) * 10 * seconds;
      const cx = x + Math.cos(piece.angle) * piece.speed * travelled + sway;
      const cy = y + Math.sin(piece.angle) * piece.speed * travelled + fall;
      const rot = piece.spin * seconds;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const hw = piece.size / 2;
      const hh = piece.size * 0.31 * Math.cos(piece.flip * seconds);
      // The four corners, flipped on their own axis, then turned.
      const ax = cos * hw - sin * hh;
      const ay = sin * hw + cos * hh;
      const bx = cos * hw + sin * hh;
      const by = sin * hw - cos * hh;
      d += `M${(cx - bx).toFixed(1)} ${(cy - by).toFixed(1)}L${(cx + ax).toFixed(1)} ${(cy + ay).toFixed(1)}L${(cx + bx).toFixed(1)} ${(cy + by).toFixed(1)}L${(cx - ax).toFixed(1)} ${(cy - ay).toFixed(1)}Z`;
    }
    return {
      d: d || 'M0 0',
      fillOpacity: Math.min(1, Math.max(0, (1 - p) * 4)),
    };
  });
  return <AnimatedPath animatedProps={animatedProps} fill={color} />;
}

const styles = StyleSheet.create({
  layer: { overflow: 'hidden', pointerEvents: 'none' },
});
