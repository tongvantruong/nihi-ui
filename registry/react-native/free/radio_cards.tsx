// ---nihi
// title: Radio Cards
// description: Plan or option cards where a thick outline moves to the picked card.
// category: selection
// tags: radio, cards, plan, pricing, shipping, option, subscription
// use: Each option has a price or a short explanation, such as plans or delivery methods.
// avoid: The options are one word each. Use Choice Chips.
// keys: Tab = Moves between cards | Space or Enter = Picks the focused card
// motion: The outline and check mark spring in on the picked card and out on the old one.
// ---

import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

const CHECK_CIRCLE =
  'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM9.29 16.29 5.7 12.7a.996.996 0 1 1 1.41-1.41L10 14.17l6.88-6.88a.996.996 0 1 1 1.41 1.41l-7.59 7.59a.996.996 0 0 1-1.41 0z';

/** One card of a RadioCards. */
export interface RadioCard<T> {
  /** What the card stands for. */
  value: T;
  /** Main text. */
  title: string;
  /** Smaller text under the title. */
  description?: string;
  /** Text at the end, such as a price. */
  trailing?: string;
  /** Icon at the start. */
  icon?: NiHiIcon;
}

export interface RadioCardsProps<T> {
  /** The cards, in reading order. */
  cards: RadioCard<T>[];
  /** The picked value, or null for none. */
  value: T | null;
  /** Called with the requested value. */
  onValueChange: (value: T) => void;
}

/**
 * Cards where one can be picked.
 *
 * ```tsx
 * <RadioCards
 *   value={plan}
 *   onValueChange={setPlan}
 *   cards={[
 *     { value: 'monthly', title: 'Monthly', trailing: '€6' },
 *     { value: 'yearly', title: 'Yearly', trailing: '€48' },
 *   ]}
 * />
 * ```
 */
export function RadioCards<T>({ cards, value, onValueChange }: RadioCardsProps<T>) {
  return (
    <View style={styles.column}>
      {cards.map((card, i) => (
        <Card key={i} card={card} on={card.value === value} onPress={() => onValueChange(card.value)} />
      ))}
    </View>
  );
}

function Card<T>({ card, on, onPress }: { card: RadioCard<T>; on: boolean; onPress: () => void }) {
  const theme = useNiHiTheme();
  const t = useSpring(on ? 1 : 0, { spring: theme.bouncy });
  const outline = useAnimatedStyle(() => {
    const v = Math.min(1, Math.max(0, t.value));
    return { borderColor: interpolateColor(v, [0, 1], [theme.line, theme.accent]), borderWidth: 1.5 + v };
  });
  const check = useAnimatedStyle(() => ({ transform: [{ scale: Math.max(0, t.value) }] }));
  const title = [styles.title, { color: theme.onSurface }];
  const Icon = card.icon;

  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={[card.title, card.trailing, card.description].filter((part) => part != null).join(', ')}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      haptics
      scale={0.98}
    >
      <Animated.View
        style={[styles.card, { backgroundColor: theme.surface, borderRadius: theme.radiusMedium }, outline]}
      >
        <View style={styles.content}>
          {Icon && <Icon color={theme.onSurface} size={24} />}
          {/* The price moves to its own line when the text is very large. */}
          <View style={styles.wrap}>
            <View style={styles.texts}>
              <Text style={title}>{card.title}</Text>
              {card.description != null && (
                <Text style={[styles.description, { color: theme.muted }]}>{card.description}</Text>
              )}
            </View>
            {card.trailing != null && <Text style={title}>{card.trailing}</Text>}
          </View>
        </View>
        <Animated.View style={check}>
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path fill={theme.accent} d={CHECK_CIRCLE} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  column: { gap: 10, alignSelf: 'stretch' },
  card: {
    minHeight: 64,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  wrap: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    columnGap: 14,
  },
  texts: { gap: 2 },
  title: { fontSize: 16, lineHeight: 16 * 1.45, fontWeight: '500' },
  description: { fontSize: 14, lineHeight: 14 * 1.45 },
});
