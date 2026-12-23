// ---nihi
// title: Success Check
// description: A circle that bounces in and draws its check mark, for the moment something is done.
// category: feedback
// tags: success, check, done, complete, confirmation, payment, order placed
// use: The end of a payment, booking or sign-up.
// avoid: The success is routine, such as saving a setting.
// a11y: Announces its label when it appears.
// motion: The circle overshoots, the mark is drawn and one ring spreads out.
// ---

import { useEffect } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Length of the check mark for a size of 1: two straight strokes. */
const MARK = Math.hypot(0.14, 0.14) + Math.hypot(0.27, 0.29);

export interface SuccessCheckProps {
  /** What succeeded, read by screen readers. */
  accessibilityLabel: string;
  /** Diameter. */
  size?: number;
  /** Defaults to the theme's success. */
  color?: string;
}

/**
 * An animated check mark. It plays once when it mounts; give it a new `key`
 * to play it again.
 *
 * ```tsx
 * <SuccessCheck accessibilityLabel="Payment received" />
 * ```
 */
export function SuccessCheck({ accessibilityLabel, size = 96, color }: SuccessCheckProps) {
  const theme = useNiHiTheme();
  const fill = color ?? theme.success;
  const circle = useSpring(1, { from: 0, spring: theme.bouncy });
  const mark = useSpring(1, { from: 0, delay: 160 });
  const length = MARK * size;
  const center = size / 2;
  const radius = size / 2;

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(accessibilityLabel);
    // Announced once, when it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ring = useAnimatedProps(() => {
    const m = Math.min(1, Math.max(0, mark.value));
    const shown = m > 0 && m < 1;
    return {
      r: radius * (1 + 0.45 * m),
      strokeOpacity: shown ? 0.5 * (1 - m) : 0,
      strokeWidth: 5 * (1 - m),
    };
  });
  const disc = useAnimatedProps(() => ({ r: radius * Math.max(0, circle.value) }));
  const check = useAnimatedProps(() => {
    const m = Math.min(1, Math.max(0, mark.value));
    return { strokeDashoffset: length * (1 - m), strokeOpacity: m > 0 ? 1 : 0 };
  });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      accessibilityLiveRegion="polite"
      style={{ width: size, height: size, overflow: 'visible' }}
    >
      <Svg width={size} height={size} style={{ overflow: 'visible' }}>
        <AnimatedCircle cx={center} cy={center} fill="none" stroke={fill} animatedProps={ring} />
        <AnimatedCircle cx={center} cy={center} fill={fill} animatedProps={disc} />
        <AnimatedPath
          d={`M${size * 0.3} ${size * 0.52}L${size * 0.44} ${size * 0.66}L${size * 0.71} ${size * 0.37}`}
          fill="none"
          stroke={theme.surface}
          strokeWidth={size * 0.08}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={`${length} ${length}`}
          animatedProps={check}
        />
      </Svg>
    </View>
  );
}
