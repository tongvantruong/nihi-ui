// ---nihi
// title: Aurora Background
// description: Large soft lights that drift slowly behind content and take their colors from your theme.
// category: effects
// tags: background, gradient, aurora, mesh, ambient, animated, hero
// use: Behind a welcome screen, a player or a paywall.
// avoid: Behind long text or dense controls.
// a11y: Hidden from screen readers. Check the contrast of text placed on top.
// motion: Drifts in a loop of about half a minute. Reduced motion shows one still picture.
// ---

import { useEffect, useId, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const LOOP = 32000;
/** Where the still picture, and the loop, start. */
const START = 0.1;

export interface AuroraBackgroundProps {
  /** The content on top. */
  children?: ReactNode;
  /** Light colors. Defaults to the first four of the theme's series. */
  colors?: string[];
  /** Color behind the lights. Defaults to the theme's surface. */
  background?: string;
  /** Opacity of each light, from 0 to 1. */
  strength?: number;
  /** Style of the outer view. Give it a size, or flex: 1 to fill the screen. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Paints drifting lights behind its children.
 *
 * ```tsx
 * <AuroraBackground style={{ flex: 1 }}>
 *   <WelcomeScreen />
 * </AuroraBackground>
 * ```
 */
export function AuroraBackground({ children, colors, background, strength = 0.5, style }: AuroraBackgroundProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const lights = colors ?? theme.series.slice(0, 4);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const drift = useSharedValue(0);

  useEffect(() => {
    if (still) {
      cancelAnimation(drift);
      drift.value = 0;
      return;
    }
    drift.value = withRepeat(withTiming(1, { duration: LOOP, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(drift);
  }, [still, drift]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  return (
    <View style={[styles.box, style]} onLayout={onLayout}>
      <View
        style={[StyleSheet.absoluteFill, styles.layer]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
      >
        {size.width > 0 && (
          <Svg width={size.width} height={size.height}>
            <Defs>
              {lights.map((color, i) => (
                <RadialGradient key={i} id={`${id}l${i}`} cx="50%" cy="50%" r="50%">
                  <Stop offset={0} stopColor={color} stopOpacity={strength} />
                  <Stop offset={0.45} stopColor={color} stopOpacity={strength * 0.35} />
                  <Stop offset={1} stopColor={color} stopOpacity={0} />
                </RadialGradient>
              ))}
            </Defs>
            <Rect width={size.width} height={size.height} fill={background ?? theme.surface} />
            {lights.map((_, i) => (
              <Light
                key={i}
                index={i}
                count={lights.length}
                fill={`url(#${id}l${i})`}
                drift={drift}
                width={size.width}
                height={size.height}
              />
            ))}
          </Svg>
        )}
      </View>
      {children}
    </View>
  );
}

function Light({
  index,
  count,
  fill,
  drift,
  width,
  height,
}: {
  index: number;
  count: number;
  fill: string;
  drift: SharedValue<number>;
  width: number;
  height: number;
}) {
  const animatedProps = useAnimatedProps(() => {
    const t = (drift.value + START) % 1;
    // Whole turns only, so the loop has no visible seam.
    const a = (t * (index % 2 === 0 ? 1 : -1) + index / count) * Math.PI * 2;
    return {
      cx: width * (0.5 + 0.42 * Math.cos(a)),
      cy: height * (0.5 + 0.42 * Math.sin(a * 2 + index)),
      r: Math.max(width, height) * (0.5 + 0.08 * Math.sin(a + index)),
    };
  });
  return <AnimatedCircle animatedProps={animatedProps} fill={fill} />;
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden' },
  layer: { pointerEvents: 'none' },
});
