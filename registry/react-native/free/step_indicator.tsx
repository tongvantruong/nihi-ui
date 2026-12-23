// ---nihi
// title: Step Indicator
// description: Named steps joined by a line that fills as each one is finished and ticked off.
// category: navigation
// tags: stepper, steps, progress, checkout, wizard, onboarding, order status
// use: A checkout or sign-up with three to five named steps.
// avoid: The amount of work left can't be counted in steps. Use Progress Bar.
// keys: Tab = Moves between finished steps | Enter or Space = Goes back to one
// a11y: Each step is read with its state, such as "Payment, current step".
// motion: The line fills first, then the next circle.
// ---

import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

export interface StepIndicatorProps {
  /** Names of the steps. */
  steps: string[];
  /** The step being done. Pass the number of steps when all are finished. */
  current: number;
  /** Called with a finished step that was tapped. Leave it out to disable going back. */
  onStepPress?: (step: number) => void;
}

/**
 * Shows how far along a series of steps is.
 *
 * ```tsx
 * <StepIndicator
 *   steps={['Cart', 'Address', 'Payment']}
 *   current={step}
 *   onStepPress={setStep}
 * />
 * ```
 */
export function StepIndicator({ steps, current, onStepPress }: StepIndicatorProps) {
  const at = useSpring(current);
  return (
    <View style={styles.row}>
      {steps.map((step, i) => (
        <Step
          key={i}
          index={i}
          name={step}
          at={at}
          current={current}
          last={i === steps.length - 1}
          onPress={i < current && onStepPress ? () => onStepPress(i) : undefined}
        />
      ))}
    </View>
  );
}

function Step({
  index: i,
  name,
  at,
  current,
  last,
  onPress,
}: {
  index: number;
  name: string;
  at: SharedValue<number>;
  current: number;
  last: boolean;
  onPress?: () => void;
}) {
  const theme = useNiHiTheme();
  const state = i < current ? 'finished' : i === current ? 'current step' : 'not started';

  const before = useAnimatedStyle(() => ({
    width: `${Math.min(Math.max(at.value * 2 - i * 2 + 1, 0), 1) * 100}%`,
  }));
  const after = useAnimatedStyle(() => ({
    width: `${Math.min(Math.max(at.value * 2 - i * 2, 0), 1) * 100}%`,
  }));
  const circle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(Math.min(Math.max(at.value - i + 1, 0), 1), [0, 1], [theme.fill, theme.accent]),
  }));
  const number = useAnimatedStyle(() => {
    const done = Math.min(Math.max(at.value - i, 0), 1);
    return {
      opacity: done > 0.5 ? 0 : 1,
      color: interpolateColor(Math.min(Math.max(at.value - i + 1, 0), 1), [0, 1], [theme.muted, theme.onAccent]),
    };
  });
  const check = useAnimatedStyle(() => {
    const done = Math.min(Math.max(at.value - i, 0), 1);
    return { opacity: done > 0.5 ? 1 : 0, transform: [{ scale: done }] };
  });

  return (
    <Pressable onPress={onPress} accessibilityLabel={`${name}, ${state}`} radius={12} style={styles.step}>
      <View style={styles.line}>
        <View style={[styles.track, i > 0 && { backgroundColor: theme.fill }]}>
          {i > 0 && <Animated.View style={[styles.filled, { backgroundColor: theme.accent }, before]} />}
        </View>
        <Animated.View style={[styles.circle, circle]}>
          <Animated.Text allowFontScaling={false} style={[styles.number, number]}>
            {i + 1}
          </Animated.Text>
          <Animated.View style={[StyleSheet.absoluteFill, styles.center, check]}>
            <Svg width={19} height={19} viewBox="0 0 24 24">
              <Path
                fill={theme.onAccent}
                d="M9 16.17 5.53 12.7a.996.996 0 0 0-1.41 0c-.39.39-.39 1.02 0 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0L9 16.17z"
              />
            </Svg>
          </Animated.View>
        </Animated.View>
        <View style={[styles.track, !last && { backgroundColor: theme.fill }]}>
          {!last && <Animated.View style={[styles.filled, { backgroundColor: theme.accent }, after]} />}
        </View>
      </View>
      <Text
        style={[
          styles.name,
          i === current ? { color: theme.onSurface, fontWeight: '600' } : { color: theme.muted, fontWeight: '400' },
        ]}
      >
        {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', alignSelf: 'stretch' },
  step: { flex: 1, gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center' },
  track: { flex: 1, height: 3 },
  filled: { height: 3 },
  circle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  name: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
