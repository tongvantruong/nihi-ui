// ---nihi
// title: Audio Visualizer
// description: Equalizer bars, in a row or a ring, that jump with the audio level and fall back slowly.
// category: media
// tags: audio, equalizer, visualizer, bars, music, podcast, playing, level, spectrum
// use: Showing that audio is playing, next to a track, a podcast or a voice note.
// avoid: There is no audio level to show. A still icon is clearer than bars that pretend.
// a11y: Decoration. Pair it with a visible play or pause button that says what is playing. It rests flat with reduced motion.
// motion: Each bar rises fast and falls slowly, like a VU meter, with its own rhythm when only one level is given.
// ---

import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedProps,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

export interface AudioVisualizerProps {
  /** How loud the audio is now, from 0 to 1. Update it many times a second. Defaults to 0. */
  level?: number;
  /** Levels from 0 to 1 per frequency band, low first. When given, they are spread over the bars and level is ignored. */
  bands?: number[];
  /** Whether audio is playing. Off, the bars fall flat. Defaults to true. */
  active?: boolean;
  /** A row of vertical bars growing from the middle, or bars around a circle growing outward. Defaults to "bars". */
  variant?: 'bars' | 'circular';
  /** Number of bars. Defaults to 5 in a row and 28 in a ring. */
  barCount?: number;
  /** Height of the row, or diameter of the ring. Defaults to 28 and 120. */
  size?: number;
  /** Bar color. Defaults to the theme accent. */
  color?: string;
}

/** The resting height of a bar, as a part of its full height. */
const REST = 0.14;

/**
 * Bars that bounce with `level` or `bands`.
 *
 * ```tsx
 * <AudioVisualizer
 *   level={player.level} // 0 to 1
 *   active={player.playing}
 * />
 * ```
 */
export function AudioVisualizer({
  level = 0,
  bands,
  active = true,
  variant = 'bars',
  barCount,
  size: given,
  color,
}: AudioVisualizerProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const fill = color ?? theme.accent;
  const isBars = variant === 'bars';
  const n = barCount ?? (isBars ? 5 : 28);
  const size = given ?? (isBars ? 28 : 120);
  const width = isBars ? n * size * 0.16 + (n - 1) * size * 0.12 : size;
  const run = active && !still;

  const levels = useSharedValue<number[]>(Array.from({ length: n }, () => 0));
  const target = useSharedValue(Math.min(1, Math.max(0, level)));
  const spectrum = useSharedValue<number[]>(bands ?? []);
  const running = useSharedValue(run);
  const time = useSharedValue(0);

  useEffect(() => {
    target.value = Math.min(1, Math.max(0, level));
  }, [level, target]);
  useEffect(() => {
    spectrum.value = bands ?? [];
  }, [bands, spectrum]);

  const stop = () => frame.setActive(false);

  const frame = useFrameCallback((info) => {
    'worklet';
    const dt = (info.timeSincePreviousFrame ?? 0) / 1000;
    time.value += dt;
    const t = time.value;
    const b = spectrum.value;
    const count = levels.value.length;
    let moving = false;
    const next: number[] = [];
    for (let i = 0; i < count; i++) {
      let aim = 0;
      if (running.value) {
        if (b.length > 0) {
          const x = count === 1 ? 0 : (i / (count - 1)) * (b.length - 1);
          const lo = b[Math.floor(x)];
          const hi = b[Math.min(Math.ceil(x), b.length - 1)];
          aim = lo + (hi - lo) * (x - Math.floor(x));
        } else {
          // One level: every bar gets its own rhythm around it.
          const speed = 5 + ((i * 7919) % 13) * 0.6;
          const phase = i * 2.39996;
          const rhythm = 0.55 + 0.3 * Math.sin(t * speed + phase) + 0.15 * Math.sin(t * speed * 2.3 + phase * 1.7);
          aim = target.value * rhythm;
        }
        aim = Math.min(1, Math.max(0, aim));
      }
      const v = levels.value[i];
      // Fast attack, slow decay.
      const rate = aim > v ? 18 : 5;
      const out = v + (aim - v) * Math.min(1, rate * dt);
      if (out > 0.002) moving = true;
      next.push(out);
    }
    levels.value = next;
    if (!running.value && !moving) runOnJS(stop)();
  }, false);

  useEffect(() => {
    running.value = run;
    if (levels.value.length !== n) levels.value = Array.from({ length: n }, () => 0);
    if (still) {
      frame.setActive(false);
      levels.value = Array.from({ length: n }, () => 0);
    } else if (run) {
      frame.setActive(true);
    }
    // When it stops, the frame callback keeps running until the bars are flat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, still, n]);

  const barsShape = useAnimatedProps(() => {
    const values = levels.value;
    const count = values.length;
    const bar = size * 0.16;
    const gap = count === 1 ? 0 : (width - count * bar) / (count - 1);
    const r = bar / 2;
    let d = '';
    for (let i = 0; i < count; i++) {
      const h = Math.max(bar, size * (REST + (1 - REST) * values[i]));
      const x = i * (bar + gap);
      const top = size / 2 - h / 2;
      const bottom = size / 2 + h / 2;
      d +=
        `M${x} ${top + r}A${r} ${r} 0 0 1 ${x + bar} ${top + r}` +
        `L${x + bar} ${bottom - r}A${r} ${r} 0 0 1 ${x} ${bottom - r}Z`;
    }
    return { d: d || 'M0 0' };
  });

  const ringShape = useAnimatedProps(() => {
    const values = levels.value;
    const count = values.length;
    const c = size / 2;
    const inner = size * 0.3;
    const reach = size * 0.18;
    let d = '';
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / count;
      const length = reach * (REST + (1 - REST) * values[i]);
      d +=
        `M${c + Math.cos(a) * inner} ${c + Math.sin(a) * inner}` +
        `L${c + Math.cos(a) * (inner + length)} ${c + Math.sin(a) * (inner + length)}`;
    }
    return { d: d || 'M0 0' };
  });

  const disc = useAnimatedProps(() => {
    const values = levels.value;
    const average = values.length === 0 ? 0 : values.reduce((s, v) => s + v, 0) / values.length;
    return { r: size * 0.3 * (0.82 + 0.12 * average), fillOpacity: 0.14 + 0.16 * average };
  });

  const stroke = Math.min(size * 0.035, ((Math.PI * 2 * size * 0.3) / n) * 0.55);

  return (
    <View
      style={{ width, height: size }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <Svg width={width} height={size}>
        {isBars ? (
          <AnimatedPath fill={fill} animatedProps={barsShape} />
        ) : (
          <>
            <AnimatedCircle cx={size / 2} cy={size / 2} fill={fill} animatedProps={disc} />
            <AnimatedPath stroke={fill} strokeWidth={stroke} strokeLinecap="round" animatedProps={ringShape} />
          </>
        )}
      </Svg>
    </View>
  );
}
