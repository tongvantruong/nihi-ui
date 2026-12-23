// ---nihi
// title: Glow Border
// description: A rainbow border that flows around its child while an AI is thinking, and calms to a thin line when it is done.
// category: effects
// tags: ai, glow, border, gradient, thinking, loading, prompt, gemini, siri, chat
// use: A prompt field, answer card or screen edge while an AI works.
// avoid: Nothing is happening. A moving border that never stops tires the eye.
// a11y: Decoration only. Announce the work in text, such as "Thinking". It holds still with reduced motion.
// motion: Colors circle the edge, with a soft glow that breathes in and out.
// ---

import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolateColor,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, G, Mask, Path, Rect } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedG = Animated.createAnimatedComponent(G);

/** Slices of the sweep gradient, each drawn in one color. */
const WEDGES = 40;
/** Room around the box for the glow. */
const BLEED = 24;

const DEFAULT_COLORS = ['#4F8BFF', '#B36BFF', '#FF6B9A', '#FFB36B', '#4FD6C9', '#4F8BFF'];

export interface GlowBorderProps {
  /** The content inside the border. */
  children: ReactNode;
  /** Whether it flows and glows. Off, it is a thin line. */
  active?: boolean;
  /** Corner radius. */
  radius?: number;
  /** Width of the border. */
  width?: number;
  /** Colors around the edge. The last should match the first. */
  colors?: string[];
  /** Style of the outer view. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Draws a flowing gradient border around its children while `active`.
 *
 * ```tsx
 * <GlowBorder active={thinking}>
 *   <PromptField value={prompt} onChangeText={setPrompt} />
 * </GlowBorder>
 * ```
 */
export function GlowBorder({
  children,
  active = true,
  radius = 24,
  width = 2,
  colors = DEFAULT_COLORS,
  style,
}: GlowBorderProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const turn = useSharedValue(0);
  const on = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    on.value = withTiming(active ? 1 : 0, {
      duration: 500,
      easing: Easing.out(Easing.cubic),
    });
  }, [active, on]);

  useEffect(() => {
    if (!active || still) {
      cancelAnimation(turn);
      return;
    }
    // Picks up from where it stopped.
    const from = turn.value % 1;
    turn.value = from;
    turn.value = withRepeat(withTiming(from + 1, { duration: 3000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(turn);
  }, [active, still, turn]);

  const wedgeColors = useMemo(() => {
    if (colors.length < 2) return [];
    const stops = colors.map((_, i) => i / (colors.length - 1));
    return Array.from({ length: WEDGES }, (_, k) => interpolateColor((k + 0.5) / WEDGES, stops, colors));
  }, [colors]);

  const glowProps = useAnimatedProps(() => ({
    opacity: on.value * 0.5 * (0.7 + 0.3 * Math.sin(turn.value * Math.PI * 4)),
  }));
  const lineProps = useAnimatedProps(() => ({ opacity: on.value }));
  const restProps = useAnimatedProps(() => ({ opacity: 1 - on.value }));

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setSize({ width: w, height: h });
  };

  const w = size.width + BLEED * 2;
  const h = size.height + BLEED * 2;
  const shape = {
    x: BLEED + width / 2,
    y: BLEED + width / 2,
    width: Math.max(0, size.width - width),
    height: Math.max(0, size.height - width),
    rx: radius,
    ry: radius,
    fill: 'none',
  };
  const wedges = (kind: string) =>
    wedgeColors.map((color, k) => (
      <Wedge key={`${kind}${k}`} index={k} color={color} turn={turn} cx={w / 2} cy={h / 2} reach={w + h} />
    ));

  return (
    <View style={style} onLayout={onLayout}>
      <View style={{ padding: width }}>
        <View
          style={{
            borderRadius: Math.max(0, radius - width),
            overflow: 'hidden',
          }}
        >
          {children}
        </View>
      </View>
      {size.width > 0 && wedgeColors.length > 0 && (
        <View
          style={[styles.layer, { left: -BLEED, top: -BLEED, width: w, height: h }]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          <Svg width={w} height={h}>
            <Defs>
              <Mask id={`${id}g`} maskUnits="userSpaceOnUse" x={0} y={0} width={w} height={h}>
                {/* A soft glow: strokes that widen as they fade. */}
                <Rect {...shape} stroke="#FFFFFF" strokeOpacity={0.08} strokeWidth={width * 4 + 12} />
                <Rect {...shape} stroke="#FFFFFF" strokeOpacity={0.15} strokeWidth={width * 4 + 6} />
                <Rect {...shape} stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={width * 4} />
              </Mask>
              <Mask id={`${id}l`} maskUnits="userSpaceOnUse" x={0} y={0} width={w} height={h}>
                <Rect {...shape} stroke="#FFFFFF" strokeWidth={width} />
              </Mask>
            </Defs>
            <AnimatedG animatedProps={restProps}>
              <Rect {...shape} stroke={theme.line} strokeWidth={1} />
            </AnimatedG>
            <AnimatedG animatedProps={glowProps} mask={`url(#${id}g)`}>
              {wedges('g')}
            </AnimatedG>
            <AnimatedG animatedProps={lineProps} mask={`url(#${id}l)`}>
              {wedges('l')}
            </AnimatedG>
          </Svg>
        </View>
      )}
    </View>
  );
}

/** One slice of the sweep gradient, turned on the UI thread. */
function Wedge({
  index,
  color,
  turn,
  cx,
  cy,
  reach,
}: {
  index: number;
  color: string;
  turn: SharedValue<number>;
  cx: number;
  cy: number;
  reach: number;
}) {
  const animatedProps = useAnimatedProps(() => {
    // A hair wider than its share, so no seam shows between slices.
    const from = ((index - 0.1) / WEDGES + turn.value) * Math.PI * 2;
    const to = ((index + 1.1) / WEDGES + turn.value) * Math.PI * 2;
    return {
      d: `M${cx} ${cy}L${(cx + Math.cos(from) * reach).toFixed(1)} ${(cy + Math.sin(from) * reach).toFixed(1)}L${(cx + Math.cos(to) * reach).toFixed(1)} ${(cy + Math.sin(to) * reach).toFixed(1)}Z`,
    };
  });
  return <AnimatedPath animatedProps={animatedProps} fill={color} />;
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', pointerEvents: 'none' },
});
