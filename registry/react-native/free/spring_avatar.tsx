// ---nihi
// title: Avatar
// description: A round photo that falls back to colored initials, with a presence dot and an optional story ring.
// category: display
// tags: avatar, profile, user, photo, initials, presence, online, story
// use: Showing who wrote, owns or attends something.
// avoid: You show several people at once. Use Avatar Stack.
// a11y: Read as the person's name and presence, not as an image.
// motion: The photo fades in over the initials. The presence dot springs in.
// ---

import { useState } from 'react';
import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

/** Whether a person can be reached: using the app now, signed in but not looking, or signed out. */
export type Presence = 'online' | 'away' | 'offline';

/** Always gives the same name the same color, as `#RRGGBB`. */
export function colorOf(name: string): string {
  let hash = 7;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) & 0xffff;
  // HSL(hash % 360, 42%, 34%) to RGB.
  const h = hash % 360;
  const s = 0.42;
  const l = 0.34;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  const hex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : [words[0]];
  return picked
    .filter((word) => word.length > 0)
    .map((word) => Array.from(word)[0].toUpperCase())
    .join('');
}

export interface SpringAvatarProps {
  /** Used for the initials, their color and screen readers. */
  name: string;
  /** The photo. Initials are shown while it loads or when it fails. */
  image?: ImageSourcePropType;
  /** Diameter. */
  size?: number;
  /** Shows a dot when set. */
  presence?: Presence;
  /** Draws a ring, for an unseen story. */
  ring?: boolean;
}

/**
 * A person's picture.
 *
 * ```tsx
 * <SpringAvatar
 *   name="Mara Lind"
 *   image={{ uri: user.photoUrl }}
 *   presence="online"
 * />
 * ```
 */
export function SpringAvatar({ name, image, size = 48, presence, ring = false }: SpringAvatarProps) {
  const theme = useNiHiTheme();
  const gap = ring ? size * 0.09 : 0;
  const dot = size * 0.28;
  const label = presence ? `${name}, ${presence}` : name;
  return (
    <View accessible accessibilityLabel={label} style={{ width: size, height: size }}>
      <View
        style={[
          styles.fill,
          {
            borderRadius: size / 2,
            padding: gap,
            borderWidth: ring ? size * 0.05 : 0,
            borderColor: theme.accent,
          },
        ]}
      >
        <View style={[styles.photo, { backgroundColor: colorOf(name) }]}>
          <Text
            allowFontScaling={false}
            style={{
              color: '#FFFFFF',
              fontSize: (size - gap * 2) * 0.38,
              lineHeight: (size - gap * 2) * 0.38,
              fontWeight: '500',
            }}
          >
            {initialsOf(name)}
          </Text>
          {image != null && <Photo source={image} />}
        </View>
      </View>
      {presence != null && (
        <PresenceDot
          size={dot}
          border={size * 0.045}
          borderColor={theme.surface}
          color={presence === 'online' ? theme.success : presence === 'away' ? theme.warning : theme.track}
        />
      )}
    </View>
  );
}

/** The photo, faded in over the initials once it has loaded, and hidden if it fails. */
function Photo({ source }: { source: ImageSourcePropType }) {
  const still = useReducedMotion();
  const opacity = useSharedValue(0);
  const [failed, setFailed] = useState(false);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  if (failed) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Image
        source={source}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
        onLoad={() => {
          opacity.value = still ? 1 : withTiming(1, { duration: 260 });
        }}
        onError={() => setFailed(true)}
      />
    </Animated.View>
  );
}

function PresenceDot({
  size,
  border,
  borderColor,
  color,
}: {
  size: number;
  border: number;
  borderColor: string;
  color: string;
}) {
  const theme = useNiHiTheme();
  const t = useSpring(1, { from: 0, spring: theme.bouncy });
  const style = useAnimatedStyle(() => ({ transform: [{ scale: t.value }] }));
  return (
    <Animated.View
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2, borderWidth: border, borderColor, backgroundColor: color },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill },
  photo: { flex: 1, borderRadius: 9999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', end: 0, bottom: 0 },
});
