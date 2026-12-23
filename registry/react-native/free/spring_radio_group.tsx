// ---nihi
// title: Spring Radio Group
// description: A list of options where one can be picked and the dot slides from the old choice to the new one.
// category: selection
// tags: radio, radio button, single choice, options, form, settings
// use: Two to six options that people should see before choosing.
// avoid: There are more than six options. Use Morph Select. | Each option needs a price or picture. Use Radio Cards.
// keys: Tab = Moves between options | Space or Enter = Picks the focused option
// motion: The dot leaves in the direction of the new choice and arrives from the old one.
// ---

import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** One option of a SpringRadioGroup. */
export interface RadioOption<T> {
  /** What the option stands for. */
  value: T;
  /** The text beside the dot. */
  label: string;
  /** Smaller text under the label. */
  description?: string;
}

export interface SpringRadioGroupProps<T> {
  /** The options, in reading order. */
  options: RadioOption<T>[];
  /** The picked value. Null picks nothing. */
  value: T | null;
  /** Called with the requested value. Leave it out to disable the group. */
  onValueChange?: (value: T) => void;
}

/**
 * Options where one can be picked.
 *
 * ```tsx
 * <SpringRadioGroup
 *   value={quality}
 *   onValueChange={setQuality}
 *   options={[
 *     { value: 'high', label: 'High' },
 *     { value: 'low', label: 'Data saver' },
 *   ]}
 * />
 * ```
 */
export function SpringRadioGroup<T>({ options, value, onValueChange }: SpringRadioGroupProps<T>) {
  const theme = useNiHiTheme();
  const picked = options.findIndex((option) => option.value === value);
  return (
    <View accessibilityRole="radiogroup" style={styles.column}>
      {options.map((option, i) => (
        <Pressable
          key={i}
          onPress={onValueChange && (() => onValueChange(option.value))}
          accessibilityLabel={option.description == null ? option.label : `${option.label}, ${option.description}`}
          accessibilityRole="radio"
          accessibilityState={{ checked: i === picked }}
          radius={theme.radiusSmall}
          scale={0.98}
          haptics
        >
          <View style={styles.row}>
            {/* -1 above the ring, 0 inside it, 1 below it. */}
            <Ring at={Math.min(1, Math.max(-1, picked - i))} visible={picked >= 0} />
            <View style={styles.texts}>
              <Text style={[styles.label, { color: theme.onSurface }]}>{option.label}</Text>
              {option.description != null && (
                <Text style={[styles.description, { color: theme.muted }]}>{option.description}</Text>
              )}
            </View>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

function Ring({ at, visible }: { at: number; visible: boolean }) {
  const theme = useNiHiTheme();
  const t = useSpring(at, { spring: theme.smooth });
  const ring = useAnimatedProps(() => {
    const near = visible ? Math.min(1, Math.max(0, 1 - Math.abs(t.value))) : 0;
    return { stroke: interpolateColor(near, [0, 1], [theme.track, theme.accent]), strokeWidth: 2 + near };
  });
  const dot = useAnimatedProps(() => {
    const near = visible ? Math.min(1, Math.max(0, 1 - Math.abs(t.value))) : 0;
    return { cy: 13 + t.value * 20, fillOpacity: near === 0 ? 0 : 1 };
  });
  // Unique per ring, so clip paths of several groups don't clash on the web.
  const clip = `nihi-radio-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <Svg width={26} height={26}>
      <Defs>
        <ClipPath id={clip}>
          <Circle cx={13} cy={13} r={11} />
        </ClipPath>
      </Defs>
      <AnimatedCircle cx={13} cy={13} r={12} fill="none" animatedProps={ring} />
      <G clipPath={`url(#${clip})`}>
        <AnimatedCircle cx={13} r={6} fill={theme.accent} animatedProps={dot} />
      </G>
    </Svg>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: 'stretch' },
  row: {
    minHeight: 48,
    paddingVertical: 11,
    paddingHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  texts: { flex: 1, gap: 2 },
  label: { fontSize: 16, lineHeight: 24 },
  description: { fontSize: 14, lineHeight: 14 * 1.45 },
});
