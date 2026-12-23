// ---nihi
// title: Mood Picker
// description: Five drawn faces from awful to great, where the picked one grows and its mouth bends into place.
// category: selection
// tags: mood, emoji, feedback, survey, satisfaction, faces, nps
// use: Asking how something felt, such as after support or a workout.
// avoid: You need an exact score. Use Star Rating.
// keys: Tab = Moves between faces | Space or Enter = Picks the focused face
// a11y: Each face has a word, and the picked word is also shown under the row.
// motion: The picked face grows while its neighbors make room.
// ---

import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const WIDTH = 64;
const HEIGHT = 72;

export interface MoodPickerProps {
  /** Index of the picked face, from worst to best. Null picks none. */
  value: number | null;
  /** Called with the index of the requested face. */
  onValueChange: (index: number) => void;
  /** One word per face, from worst to best. */
  labels?: string[];
}

const LABELS = ['Awful', 'Bad', 'Okay', 'Good', 'Great'];

/**
 * A row of faces to pick a mood from.
 *
 * ```tsx
 * <MoodPicker value={mood} onValueChange={setMood} />
 * ```
 */
export function MoodPicker({ value, onValueChange, labels = LABELS }: MoodPickerProps) {
  const theme = useNiHiTheme();
  return (
    <View style={styles.column}>
      <View style={styles.row}>
        {labels.map((label, i) => (
          <Face
            key={i}
            label={label}
            on={i === value}
            smile={labels.length < 2 ? 1 : (i / (labels.length - 1)) * 2 - 1}
            onPress={() => onValueChange(i)}
          />
        ))}
      </View>
      <Text
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[styles.word, { color: theme.onSurface }]}
      >
        {value == null ? ' ' : labels[value]}
      </Text>
    </View>
  );
}

function Face({ label, on, smile, onPress }: { label: string; on: boolean; smile: number; onPress: () => void }) {
  const theme = useNiHiTheme();
  const t = useSpring(on ? 1 : 0, { spring: theme.bouncy });

  const disc = useAnimatedProps(() => ({
    r: 19 + 9 * t.value,
    fill: interpolateColor(Math.min(1, Math.max(0, t.value)), [0, 1], [theme.fill, theme.accent]),
  }));
  const ink = useAnimatedProps(() => {
    const r = 19 + 9 * t.value;
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;
    const color = interpolateColor(Math.min(1, Math.max(0, t.value)), [0, 1], [theme.onSurface, theme.onAccent]);
    const bend = smile * r * 0.42 * (0.6 + 0.4 * t.value);
    const y = cy + r * 0.4 - bend * 0.35;
    const d = `M${cx - r * 0.42} ${y} Q${cx} ${y + bend * 1.6} ${cx + r * 0.42} ${y}`;
    return { d, stroke: color, strokeWidth: r * 0.13 };
  });
  const eyesFill = useAnimatedProps(() => {
    const r = 19 + 9 * t.value;
    const cx = WIDTH / 2;
    const eyeY = HEIGHT / 2 - r * 0.18;
    const eye = r * 0.1;
    const d = [-1, 1]
      .map((side) => {
        const x = cx + side * r * 0.36;
        return `M${x - eye} ${eyeY} a${eye} ${eye} 0 1 0 ${eye * 2} 0 a${eye} ${eye} 0 1 0 ${-eye * 2} 0`;
      })
      .join(' ');
    return {
      d,
      fill: interpolateColor(Math.min(1, Math.max(0, t.value)), [0, 1], [theme.onSurface, theme.onAccent]),
    };
  });

  return (
    <View style={styles.slot}>
      <Pressable
        onPress={onPress}
        accessibilityLabel={label}
        accessibilityRole="radio"
        accessibilityState={{ checked: on }}
        radius={32}
        haptics
      >
        <Svg width="100%" height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={styles.face}>
          <AnimatedCircle cx={WIDTH / 2} cy={HEIGHT / 2} animatedProps={disc} />
          <AnimatedPath animatedProps={eyesFill} />
          <AnimatedPath animatedProps={ink} fill="none" strokeLinecap="round" />
        </Svg>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { alignItems: 'center', gap: 14 },
  row: { flexDirection: 'row', justifyContent: 'center', alignSelf: 'stretch' },
  slot: { width: WIDTH, flexShrink: 1, minWidth: 0 },
  face: { overflow: 'visible' },
  word: { fontSize: 17, lineHeight: 17 * 1.45, fontWeight: '500' },
});
