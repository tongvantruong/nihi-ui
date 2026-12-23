// ---nihi
// title: Choice Chips
// description: Filter chips for one or several choices, whose check mark pushes the text aside with a spring.
// category: selection
// tags: chips, filter, tags, multi select, toggle, categories, interests
// use: Short filters or interests that should all be visible.
// avoid: The options switch between screens. Use Spring Tabs.
// keys: Tab = Moves between chips | Space or Enter = Picks or clears the chip
// motion: A picked chip widens to fit its check mark.
// ---

import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

const CHECK =
  'M9 16.17 5.53 12.7a.996.996 0 0 0-1.41 0c-.39.39-.39 1.02 0 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0L9 16.17z';

export interface ChoiceChipsProps<T> {
  /** Labels by value, in reading order. */
  options: ReadonlyMap<T, string>;
  /** The picked values. */
  selected: ReadonlySet<T>;
  /** Called with a new set of picked values. */
  onValueChange: (selected: Set<T>) => void;
  /** Whether several can be picked at once. Defaults to true. */
  multiple?: boolean;
}

/**
 * Chips that can be picked.
 *
 * ```tsx
 * <ChoiceChips
 *   options={new Map([['veg', 'Vegetarian'], ['gf', 'Gluten free']])}
 *   selected={diets}
 *   onValueChange={setDiets}
 * />
 * ```
 */
export function ChoiceChips<T>({ options, selected, onValueChange, multiple = true }: ChoiceChipsProps<T>) {
  const toggle = (value: T) => {
    if (!multiple) return onValueChange(new Set([value]));
    const next = new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    onValueChange(next);
  };
  return (
    <View style={styles.wrap}>
      {[...options].map(([value, label], i) => (
        <Chip key={i} label={label} on={selected.has(value)} radio={!multiple} onPress={() => toggle(value)} />
      ))}
    </View>
  );
}

function Chip({ label, on, radio, onPress }: { label: string; on: boolean; radio: boolean; onPress: () => void }) {
  const theme = useNiHiTheme();
  const t = useSpring(on ? 1 : 0, { spring: theme.bouncy });
  const chip = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(Math.min(1, Math.max(0, t.value)), [0, 1], [theme.fill, theme.accent]),
  }));
  const text = useAnimatedStyle(() => ({
    color: interpolateColor(Math.min(1, Math.max(0, t.value)), [0, 1], [theme.onSurface, theme.onAccent]),
  }));
  // The check mark and its gap are 24 wide; the slot opens with the spring.
  const slot = useAnimatedStyle(() => ({ width: 24 * Math.min(1.2, Math.max(0, t.value)) }));
  const mark = useAnimatedStyle(() => ({ transform: [{ scale: Math.min(1, Math.max(0, t.value)) }] }));
  const onMark = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, t.value)) }));

  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityRole={radio ? 'radio' : 'checkbox'}
      accessibilityState={{ checked: on }}
      radius={22}
      haptics
    >
      <Animated.View style={[styles.chip, chip]}>
        <Animated.View style={[styles.slot, slot]}>
          <Animated.View style={[styles.mark, mark]}>
            <Check color={theme.onSurface} />
            <Animated.View style={[StyleSheet.absoluteFill, onMark]}>
              <Check color={theme.onAccent} />
            </Animated.View>
          </Animated.View>
        </Animated.View>
        <Animated.Text style={[styles.label, text]} numberOfLines={1}>
          {label}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

function Check({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path fill={color} d={CHECK} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
  },
  slot: { overflow: 'hidden', height: 18 },
  mark: { position: 'absolute', start: 0, top: 0, width: 18, height: 18 },
  label: { flexShrink: 1, fontSize: 15, lineHeight: 15 * 1.45, fontWeight: '500' },
});
