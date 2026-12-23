// ---nihi
// title: Spring Checkbox
// description: A checkbox whose mark draws itself, with a label, an optional description and a mixed state.
// category: selection
// tags: checkbox, check, form, terms, multi select, indeterminate
// use: People can pick several options, or agree to something before continuing.
// avoid: The change applies right away. Use Tactile Switch. | Only one option can be picked. Use Spring Radio Group.
// keys: Space or Enter = Checks or unchecks
// a11y: The whole row is the tap target, and the label is read with the state.
// motion: The box fills with a bounce while the mark is drawn from left to right.
// ---

import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const BOX = 26;
const CHECK = { d: 'M7.5 13.5L11.5 17.5L18.8 9.5', length: Math.hypot(4, 4) + Math.hypot(7.3, 8) };
const DASH = { d: 'M8 13L18 13', length: 10 };

export interface SpringCheckboxProps {
  /** Whether it is checked. Null draws a dash, for a partly checked group. */
  value: boolean | null;
  /** The text beside the box. */
  label: string;
  /** Smaller text under the label. */
  description?: string;
  /** Called with the requested value. A mixed box asks to be checked. Leave it out to disable the checkbox. */
  onValueChange?: (value: boolean) => void;
}

/**
 * A labeled checkbox.
 *
 * ```tsx
 * <SpringCheckbox
 *   value={accepted}
 *   label="I accept the terms"
 *   onValueChange={setAccepted}
 * />
 * ```
 */
export function SpringCheckbox({ value, label, description, onValueChange }: SpringCheckboxProps) {
  const theme = useNiHiTheme();
  const t = useSpring(value === false ? 0 : 1, { spring: theme.bouncy });
  const mark = value == null ? DASH : CHECK;

  const fill = useAnimatedProps(() => {
    const s = 0.5 + 0.5 * t.value;
    const size = BOX * s;
    return {
      x: (BOX - size) / 2,
      y: (BOX - size) / 2,
      width: size,
      height: size,
      rx: 8 * s,
      fillOpacity: Math.min(1, Math.max(0, t.value)),
    };
  });
  const stroke = useAnimatedProps(() => {
    const shown = Math.min(1, Math.max(0, t.value));
    return { strokeDashoffset: mark.length * (1 - shown), strokeOpacity: shown };
  });

  return (
    <Pressable
      onPress={onValueChange && (() => onValueChange(!(value ?? false)))}
      accessibilityLabel={description == null ? label : `${label}, ${description}`}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value ?? 'mixed' }}
      scale={0.98}
      radius={theme.radiusSmall}
      haptics
      style={styles.stretch}
    >
      <View style={[styles.row, { opacity: onValueChange ? 1 : 0.45 }]}>
        <Svg width={BOX} height={BOX} style={styles.box}>
          <Rect x={1} y={1} width={BOX - 2} height={BOX - 2} rx={7} fill="none" stroke={theme.track} strokeWidth={2} />
          <AnimatedRect fill={theme.accent} animatedProps={fill} />
          <AnimatedPath
            d={mark.d}
            fill="none"
            stroke={theme.onAccent}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={[mark.length, mark.length]}
            animatedProps={stroke}
          />
        </Svg>
        <View style={styles.texts}>
          <Text style={[styles.label, { color: theme.onSurface }]}>{label}</Text>
          {description != null && <Text style={[styles.description, { color: theme.muted }]}>{description}</Text>}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stretch: { alignSelf: 'stretch' },
  row: {
    minHeight: 48,
    paddingVertical: 11,
    paddingHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  box: { overflow: 'visible' },
  texts: { flexShrink: 1, gap: 2 },
  label: { fontSize: 16, lineHeight: 24 },
  description: { fontSize: 14, lineHeight: 14 * 1.45 },
});
