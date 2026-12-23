// ---nihi
// title: Count Badge
// description: A small counter on the corner of an icon that pops whenever its number grows.
// category: display
// tags: badge, notification, count, unread, dot, cart
// use: Unread messages, items in a cart or other things to look at.
// avoid: The number is always there and nobody needs to act on it.
// a11y: The number is read together with the icon it belongs to.
// motion: Pops when the number goes up, and shrinks away at zero.
// ---

import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

export interface CountBadgeProps {
  /** The number. Zero hides the badge. */
  count: number;
  /** What the badge sits on. */
  children: ReactNode;
  /** Larger numbers are shown as "99+". */
  max?: number;
  /** Shows a dot without the number. */
  dot?: boolean;
}

/**
 * Puts a counter on the corner of its children.
 *
 * ```tsx
 * <CountBadge count={unread}>
 *   <BellIcon />
 * </CountBadge>
 * ```
 */
export function CountBadge({ count, children, max = 99, dot = false }: CountBadgeProps) {
  const [previous, setPrevious] = useState(count);
  const [pops, setPops] = useState(0);
  // Keeps the last number while the badge shrinks away.
  const [shown, setShown] = useState(count);
  if (count !== previous) {
    setPrevious(count);
    if (count > previous) setPops(pops + 1);
    if (count > 0) setShown(count);
  }
  const text = shown > max ? `${max}+` : `${shown}`;

  return (
    <View accessible accessibilityLabel={count > 0 ? `${text} new` : undefined} style={styles.box}>
      {children}
      <View style={[styles.corner, dot ? styles.dotCorner : styles.countCorner]} pointerEvents="none">
        <Badge key={pops} from={pops === 0 ? undefined : 1.5} visible={count > 0} dot={dot} text={text} />
      </View>
    </View>
  );
}

function Badge({ from, visible, dot, text }: { from?: number; visible: boolean; dot: boolean; text: string }) {
  const theme = useNiHiTheme();
  const t = useSpring(visible ? 1 : 0, { from, spring: theme.bouncy });
  const style = useAnimatedStyle(() => ({ transform: [{ scale: t.value < 0 ? 0 : t.value }] }));
  const height = dot ? 11 : 21;
  return (
    <Animated.View
      style={[
        styles.badge,
        { height, minWidth: height, paddingHorizontal: dot ? 0 : 5, backgroundColor: theme.danger },
        style,
      ]}
    >
      {!dot && (
        <Text
          allowFontScaling={false}
          style={{ color: theme.surface, fontSize: 12.5, lineHeight: 12.5 * 1.1, fontWeight: '600' }}
        >
          {text}
        </Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'flex-start' },
  corner: { position: 'absolute' },
  dotCorner: { top: 0, end: 0 },
  countCorner: { top: -7, end: -9 },
  badge: { borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
