// ---nihi
// title: Icon Picker
// description: A grid of icons to choose one from, such as a category for an expense. The chosen icon fills with its color and pops.
// category: selection
// tags: icon, picker, category, grid, emoji, symbol, choose, select, expense, label
// use: Picking an icon for a category, an account, a list or a habit.
// avoid: The icons mean nothing without words and there are only a few choices. Use Choice Chips with labels.
// keys: Tab = Moves between icons | Enter or Space = Chooses the focused icon
// a11y: Each icon is a selectable button read by its label, and the chosen one is selected.
// motion: The chosen icon pops on a bouncy spring while its circle fills in.
// ---

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { contentOn, useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

/** One choice in an IconPicker. */
export interface IconChoice<T> {
  /** What onChange reports. */
  value: T;
  /** The icon to show. */
  icon: NiHiIcon;
  /** Read by screen readers and shown under the icon when showLabels is true. */
  label: string;
  /** Fill when chosen, as #RRGGBB. Defaults to the theme's accent. */
  color?: string;
}

export interface IconPickerProps<T> {
  /** The icons to choose from. */
  choices: IconChoice<T>[];
  /** The chosen value, or null for none. */
  value: T | null;
  /** Called with the tapped choice's value. */
  onChange: (value: T) => void;
  /** Whether labels show under the icons. */
  showLabels?: boolean;
  /** Smallest cell width. Cells stretch to fill each row. */
  cellSize?: number;
}

const GAP = 8;

/**
 * A grid of choices; value is the chosen one.
 *
 * ```tsx
 * <IconPicker
 *   value={category}
 *   onChange={setCategory}
 *   choices={[
 *     { value: 'food', icon: Food, label: 'Food' },
 *     { value: 'travel', icon: Plane, label: 'Travel' },
 *   ]}
 * />
 * ```
 */
export function IconPicker<T>({ choices, value, onChange, showLabels = true, cellSize = 64 }: IconPickerProps<T>) {
  const [width, setWidth] = useState(0);
  const columns = Math.max(1, Math.floor((width + GAP) / (cellSize + GAP)));
  const side = width > 0 ? (width - GAP * (columns - 1)) / columns : cellSize;
  return (
    <View style={styles.grid} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {choices.map((choice) => (
        <View key={String(choice.value)} style={{ width: side }}>
          <Choice
            choice={choice}
            chosen={choice.value === value}
            showLabel={showLabels}
            onPress={() => onChange(choice.value)}
          />
        </View>
      ))}
    </View>
  );
}

function Choice<T>({
  choice,
  chosen,
  showLabel,
  onPress,
}: {
  choice: IconChoice<T>;
  chosen: boolean;
  showLabel: boolean;
  onPress: () => void;
}) {
  const theme = useNiHiTheme();
  const fill = choice.color ?? theme.accent;
  const t = useSpring(chosen ? 1 : 0, { spring: theme.bouncy });
  const circle = useAnimatedStyle(() => {
    const shown = Math.min(1, Math.max(0, t.value));
    // Only the overshoot past 1 grows it, so the pop comes from the spring.
    return { transform: [{ scale: 1 + (t.value - shown) * 0.8 }] };
  });
  const tint = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, t.value)) }));
  const Icon = choice.icon;
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={choice.label}
      accessibilityState={{ selected: chosen }}
      radius={theme.radiusMedium}
    >
      <View style={styles.choice}>
        <Animated.View style={[styles.circle, { backgroundColor: theme.fill }, circle]}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.round, { backgroundColor: fill }, tint]} />
          {/* Above the fill layer, which is positioned and would otherwise paint over it on the web. */}
          <View style={styles.above}>
            <Icon color={chosen ? contentOn(fill) : theme.onSurface} size={26} />
          </View>
        </Animated.View>
        {showLabel && (
          <Text
            numberOfLines={2}
            style={[
              styles.label,
              { color: chosen ? theme.onSurface : theme.muted, fontWeight: chosen ? '600' : '500' },
            ]}
          >
            {choice.label}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: 12 },
  choice: { alignItems: 'center', paddingVertical: 4, gap: 6 },
  circle: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  above: { zIndex: 1 },
  round: { borderRadius: 26 },
  label: { fontSize: 12, lineHeight: 15, textAlign: 'center' },
});
