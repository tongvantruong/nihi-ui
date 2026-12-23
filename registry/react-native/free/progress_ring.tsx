// ---nihi
// title: Progress Ring
// description: A ring that fills with a spring around a number, icon or avatar.
// category: display
// tags: progress, ring, circle, circular, goal, percent, fitness, storage
// use: One goal or quota, such as steps today or storage used.
// avoid: You compare several values. Use Activity Rings or Bar Chart.
// a11y: Read as the label with its percentage.
// motion: Fills from the top when it first appears and springs to later values.
// ---

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const FILL = { mass: 1, stiffness: 90, damping: 15 };

export interface ProgressRingProps {
  /** From 0 to 1. */
  value: number;
  /** What is measured, read by screen readers. */
  accessibilityLabel: string;
  /** Diameter. */
  size?: number;
  /** Width of the ring. */
  thickness?: number;
  /** Color of the filled part. Defaults to the theme's accent. */
  color?: string;
  /** Shown in the middle. */
  children?: ReactNode;
}

/**
 * A round progress bar.
 *
 * ```tsx
 * <ProgressRing value={0.72} accessibilityLabel="Steps today">
 *   <Text>72%</Text>
 * </ProgressRing>
 * ```
 */
export function ProgressRing({
  value,
  accessibilityLabel,
  size = 140,
  thickness = 14,
  color,
  children,
}: ProgressRingProps) {
  const theme = useNiHiTheme();
  const t = useSpring(Math.min(1, Math.max(0, value)), { from: 0, spring: FILL });
  const r = (size - thickness) / 2;
  const around = 2 * Math.PI * r;

  const arc = useAnimatedProps(() => {
    const shown = Math.min(t.value, 1);
    return {
      strokeDashoffset: around * (1 - shown),
      strokeOpacity: t.value <= 0.001 ? 0 : 1,
    };
  });

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: `${Math.round(value * 100)}%` }}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={theme.fill} strokeWidth={thickness} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color ?? theme.accent}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={[around, around]}
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          animatedProps={arc}
        />
      </Svg>
      <View style={[styles.middle, { padding: thickness * 1.6 }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  middle: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
