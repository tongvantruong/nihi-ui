// ---nihi
// title: Expandable Text
// description: Long text that is cut after a few lines and unrolls smoothly with "Read more".
// category: display
// tags: read more, text, truncate, description, collapse, bio, review
// use: Descriptions, bios and reviews above other content.
// avoid: The text is the main content of the screen. Show all of it.
// keys: Enter or Space = Unrolls or rolls up the text
// a11y: Screen readers get the full text right away.
// motion: The height springs open while the fade at the last line disappears.
// ---

import { useId, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

export interface ExpandableTextProps {
  /** The full text. */
  children: string;
  /** Lines shown at first. */
  maxLines?: number;
  /** Text style. Defaults to 16 points with a line height of 24. */
  style?: StyleProp<TextStyle>;
  /** Text of the button while closed. */
  moreLabel?: string;
  /** Text of the button while open. */
  lessLabel?: string;
  /** The color behind the text, which the last line fades into while closed. Defaults to the theme's surface. */
  fadeColor?: string;
}

/**
 * Text with a "Read more" button when it is too long.
 *
 * ```tsx
 * <ExpandableText maxLines={3}>{listing.description}</ExpandableText>
 * ```
 */
export function ExpandableText({
  children,
  maxLines = 3,
  style,
  moreLabel = 'Read more',
  lessLabel = 'Show less',
  fadeColor,
}: ExpandableTextProps) {
  const theme = useNiHiTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(0);
  const [width, setWidth] = useState(0);
  const flat: TextStyle = StyleSheet.flatten([{ color: theme.onSurface, fontSize: 16 }, style]) ?? {};
  const lineHeight = flat.lineHeight ?? (flat.fontSize ?? 16) * 1.5;
  const textStyle = [flat, { lineHeight }];
  const short = lineHeight * maxLines;
  const long = full > short + 1;
  const t = useSpring(open ? 1 : 0);

  const box = useAnimatedStyle(() => {
    const shown = Math.min(1, Math.max(0, t.value));
    return { height: long ? short + (full - short) * shown : undefined };
  });
  const fade = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.max(0, t.value)) }));

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={[styles.clip, { maxHeight: full === 0 ? short : undefined }, box]}>
        <Text style={textStyle} onLayout={(e) => setFull(e.nativeEvent.layout.height)}>
          {children}
        </Text>
        {long && (
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, fade]}>
            {/* Fades the bottom of the text to 15%, as the Flutter version's mask does. */}
            <Svg width={width} height={short}>
              <Defs>
                <LinearGradient id={`fade${id}`} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset={0.45} stopColor={fadeColor ?? theme.surface} stopOpacity={0} />
                  <Stop offset={1} stopColor={fadeColor ?? theme.surface} stopOpacity={0.85} />
                </LinearGradient>
              </Defs>
              <Rect width={width} height={short} fill={`url(#fade${id})`} />
            </Svg>
          </Animated.View>
        )}
      </Animated.View>
      {long && (
        <Pressable
          onPress={() => setOpen(!open)}
          accessibilityLabel={open ? lessLabel : moreLabel}
          accessibilityState={{ expanded: open }}
          radius={8}
          style={styles.button}
        >
          <Text style={[textStyle, { fontWeight: '600' }]}>{open ? lessLabel : moreLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  button: { minHeight: 44, minWidth: 44, alignSelf: 'flex-start', justifyContent: 'center' },
});
