// ---nihi
// title: Empty State
// description: A friendly placeholder for empty screens, with a gently floating icon and one clear action.
// category: display
// tags: empty, placeholder, no results, zero state, onboarding, blank
// use: A list has nothing in it yet, or a search found nothing.
// avoid: Content is still loading. Use Skeleton.
// a11y: The title is a heading, and the picture is ignored by screen readers.
// motion: The icon springs in and then stays still.
// ---

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';
import { SpringButton } from './spring_button';

/** Mixes two #RRGGBB colors, like Color.lerp. */
function mix(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t));
  return `rgb(${out.join(', ')})`;
}

export interface EmptyStateProps {
  /** Drawn above the title. */
  icon: NiHiIcon;
  /** What is missing. */
  title: string;
  /** Why, or what will appear here. */
  text?: string;
  /** Text of the button. No button is shown without it. */
  actionLabel?: string;
  /** Called by the button. */
  onAction?: () => void;
}

/**
 * Explains an empty screen and what to do next.
 *
 * ```tsx
 * <EmptyState
 *   icon={LuggageIcon}
 *   title="No trips yet"
 *   text="Trips you plan or join show up here."
 *   actionLabel="Plan a trip"
 *   onAction={planTrip}
 * />
 * ```
 */
export function EmptyState({ icon: Icon, title, text, actionLabel, onAction }: EmptyStateProps) {
  const theme = useNiHiTheme();
  return (
    <View style={styles.column}>
      <View style={styles.picture} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Tile angle={-0.24} x={-34} y={6} color={mix(theme.surface, theme.accent, 0.12)} />
        <Tile angle={0.24} x={34} y={6} color={mix(theme.surface, theme.accent, 0.12)} />
        <Tile angle={0} x={0} y={0} color={theme.accent}>
          <Icon size={34} color={theme.onAccent} />
        </Tile>
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.onSurface }]}>
        {title}
      </Text>
      {text != null && <Text style={[styles.text, { color: theme.muted }]}>{text}</Text>}
      {actionLabel != null && (
        <View style={styles.action}>
          <SpringButton label={actionLabel} onPress={onAction} />
        </View>
      )}
    </View>
  );
}

function Tile({
  angle,
  x,
  y,
  color,
  children,
}: {
  angle: number;
  x: number;
  y: number;
  color: string;
  children?: ReactNode;
}) {
  const theme = useNiHiTheme();
  const t = useSpring(1, { from: 0, delay: children == null ? 90 : 0, spring: theme.bouncy });
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: x * t.value },
      { translateY: y * t.value },
      { rotate: `${angle * t.value}rad` },
      { scale: 0.7 + 0.3 * t.value },
    ],
  }));
  return <Animated.View style={[styles.tile, { backgroundColor: color }, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  column: { alignItems: 'center' },
  picture: { height: 110, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  tile: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: 16,
    fontSize: 22,
    lineHeight: 22 * 1.45,
    letterSpacing: -0.4,
    fontWeight: '500',
    textAlign: 'center',
  },
  text: { marginTop: 6, fontSize: 16, lineHeight: 16 * 1.4, textAlign: 'center' },
  action: { marginTop: 20 },
});
