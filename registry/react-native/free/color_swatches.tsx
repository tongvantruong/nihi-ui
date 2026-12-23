// ---nihi
// title: Color Swatches
// description: Round color choices with a ring that springs around the picked one.
// category: selection
// tags: color, swatch, picker, palette, variant, product, theme
// use: A fixed set of colors, such as product variants or label colors.
// avoid: People need any color they can imagine.
// keys: Tab = Moves between colors | Space or Enter = Picks the focused color
// a11y: Every color has a name, so the choice does not depend on seeing it.
// motion: The ring grows around the new color while the old ring closes.
// ---

import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

export interface ColorSwatchesProps {
  /** Colors by the name that screen readers say. */
  colors: Record<string, string>;
  /** The picked color, or null for none. */
  value: string | null;
  /** Called with the requested color. */
  onValueChange: (color: string) => void;
  /** Diameter of each color. The tap target is always at least 48. Defaults to 34. */
  size?: number;
}

/**
 * Colors where one can be picked.
 *
 * ```tsx
 * <ColorSwatches
 *   colors={{ Sand: '#D9C7A3', Ink: '#1C2733' }}
 *   value={color}
 *   onValueChange={setColor}
 * />
 * ```
 */
export function ColorSwatches({ colors, value, onValueChange, size = 34 }: ColorSwatchesProps) {
  return (
    <View style={styles.wrap}>
      {Object.entries(colors).map(([name, color]) => (
        <Swatch
          key={name}
          name={name}
          color={color}
          size={size}
          on={value != null && color.toLowerCase() === value.toLowerCase()}
          onPress={() => onValueChange(color)}
        />
      ))}
    </View>
  );
}

function Swatch({
  name,
  color,
  size,
  on,
  onPress,
}: {
  name: string;
  color: string;
  size: number;
  on: boolean;
  onPress: () => void;
}) {
  const theme = useNiHiTheme();
  const t = useSpring(on ? 1 : 0, { spring: theme.bouncy });
  const box = Math.max(48, size + 14);
  // The color keeps its size; only the ring around it grows and fades.
  const ring = useAnimatedStyle(() => {
    const d = size + 10 * t.value;
    return { width: d, height: d, borderRadius: d / 2, opacity: Math.min(1, Math.max(0, t.value)) };
  });

  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={name}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      radius={24}
      scale={0.88}
      haptics
    >
      <View style={[styles.center, { width: box, height: box }]}>
        <Animated.View style={[styles.ring, { borderColor: theme.onSurface }, ring]} />
        <View
          style={{
            width: size - 4,
            height: size - 4,
            borderRadius: (size - 4) / 2,
            backgroundColor: color,
            borderWidth: 1,
            borderColor: theme.line,
          }}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  center: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderWidth: 2 },
});
