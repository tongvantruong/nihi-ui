// ---nihi
// title: Avatar Stack
// description: Overlapping avatars that fan out when tapped, with a counter for everyone who doesn't fit.
// category: display
// tags: avatars, group, members, team, attendees, facepile, participants
// use: Showing who shares a trip, document or chat.
// avoid: People need to find one name. Show a list.
// keys: Enter or Space = Spreads or gathers the avatars
// a11y: Read as one sentence with the names.
// motion: Avatars slide apart with a spring and gather again on the next tap.
// ---

import { useState, type ReactNode } from 'react';
import { I18nManager, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { SpringAvatar } from './spring_avatar';
import { useSpring } from './spring_builder';

export interface AvatarStackProps {
  /** Everyone in the group. */
  names: string[];
  /** Photos by name. */
  images?: Record<string, ImageSourcePropType>;
  /** How many avatars are drawn before the counter. */
  max?: number;
  /** Diameter of each avatar. */
  size?: number;
  /** Color of the thin gap around each avatar. Match the color behind the stack. Defaults to the theme's surface. */
  background?: string;
}

/**
 * A pile of SpringAvatars.
 *
 * ```tsx
 * <AvatarStack names={['Mara Lind', 'Theo Park', 'Ines Rocha']} />
 * ```
 */
export function AvatarStack({ names, images = {}, max = 4, size = 44, background }: AvatarStackProps) {
  const theme = useNiHiTheme();
  const [spread, setSpread] = useState(false);
  const shown = names.slice(0, max);
  const hidden = names.length - shown.length;
  const count = shown.length + (hidden > 0 ? 1 : 0);
  const step = useSpring(spread ? 1.04 : 0.68, { spring: theme.bouncy });
  const box = useAnimatedStyle(() => ({ width: size + size * step.value * (count - 1) }));
  const ring = background ?? theme.surface;

  return (
    <Pressable
      onPress={() => setSpread(!spread)}
      accessibilityLabel={shown.join(', ') + (hidden > 0 ? ` and ${hidden} more` : '')}
      radius={size / 2}
    >
      <Animated.View style={[{ height: size }, box]}>
        {shown.map((name, i) => (
          <Slot key={name + i} index={i} step={step} size={size} ring={ring}>
            <SpringAvatar name={name} image={images[name]} size={size - 4} />
          </Slot>
        ))}
        {hidden > 0 && (
          <Slot index={shown.length} step={step} size={size} ring={ring}>
            <View style={[styles.more, { backgroundColor: theme.accent, borderRadius: size }]}>
              <Text
                allowFontScaling={false}
                style={{
                  color: theme.onAccent,
                  fontSize: size * 0.32,
                  lineHeight: size * 0.32 * 1.45,
                  fontWeight: '600',
                }}
              >
                +{hidden}
              </Text>
            </View>
          </Slot>
        )}
      </Animated.View>
    </Pressable>
  );
}

function Slot({
  index,
  step,
  size,
  ring,
  children,
}: {
  index: number;
  step: SharedValue<number>;
  size: number;
  ring: string;
  children: ReactNode;
}) {
  const rtl = I18nManager.isRTL;
  const place = useAnimatedStyle(() => ({ [rtl ? 'right' : 'left']: size * step.value * index }));
  return (
    <Animated.View
      style={[styles.slot, { width: size, height: size, borderRadius: size / 2, backgroundColor: ring }, place]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', top: 0, padding: 2 },
  more: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
