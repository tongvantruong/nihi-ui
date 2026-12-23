// ---nihi
// title: Expandable Card
// description: A card that opens in place to show its details and turns its chevron over.
// category: cards
// tags: expand, card, details, collapse, show more, order, disclosure
// use: One item with extra detail that most people don't need.
// avoid: There are many of them in a list of questions. Use Spring Accordion.
// keys: Enter or Space = Opens or closes the card
// a11y: Announces whether it is expanded. Closed details can't be reached by accident.
// motion: The height springs open while the details fade in.
// ---

import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

export interface ExpandableCardProps {
  /** Main text of the header. */
  title: string;
  /** Smaller text under the title. */
  subtitle?: string;
  /** Shown before the title. */
  leading?: ReactNode;
  /** Shown while open. */
  details: ReactNode;
  /** Whether it starts open. */
  initiallyOpen?: boolean;
}

/**
 * A card with a header that shows or hides its details.
 *
 * ```tsx
 * <ExpandableCard
 *   title="Order 1042"
 *   subtitle="Arrives tomorrow"
 *   details={<OrderLines />}
 * />
 * ```
 */
export function ExpandableCard({ title, subtitle, leading, details, initiallyOpen = false }: ExpandableCardProps) {
  const theme = useNiHiTheme();
  const [open, setOpen] = useState(initiallyOpen);
  const t = useSpring(open ? 1 : 0);
  const height = useSharedValue(0);

  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${t.value * 3.1416}rad` }] }));
  const body = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, t.value));
    return { height: height.value * k, opacity: k };
  });

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderRadius: theme.radiusMedium, borderColor: theme.line },
      ]}
    >
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')}
        accessibilityState={{ expanded: open }}
        scale={0.985}
      >
        <View style={styles.header}>
          {leading}
          <View style={styles.texts}>
            <Text style={[styles.title, { color: theme.onSurface }]}>{title}</Text>
            {subtitle != null && <Text style={[styles.subtitle, { color: theme.muted }]}>{subtitle}</Text>}
          </View>
          <Animated.View style={chevron}>
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path
                fill={theme.muted}
                d="M15.88 9.29 12 13.17 8.12 9.29a.996.996 0 1 0-1.41 1.41l4.59 4.59c.39.39 1.02.39 1.41 0l4.59-4.59a.996.996 0 0 0 0-1.41c-.39-.38-1.03-.39-1.42 0z"
              />
            </Svg>
          </Animated.View>
        </View>
      </Pressable>
      <Animated.View
        style={[styles.clip, body]}
        pointerEvents={open ? 'auto' : 'none'}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        accessibilityElementsHidden={!open}
      >
        {/* Laid out at full height all the time, so the content never reflows while it opens. */}
        <View
          style={styles.details}
          onLayout={(event) => {
            height.value = event.nativeEvent.layout.height;
          }}
        >
          {details}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch', borderWidth: 1, overflow: 'hidden' },
  header: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  texts: { flex: 1 },
  title: { fontSize: 17, lineHeight: 17 * 1.45, fontWeight: '500' },
  subtitle: { fontSize: 15, lineHeight: 15 * 1.45 },
  clip: { overflow: 'hidden' },
  details: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16, paddingBottom: 16 },
});
