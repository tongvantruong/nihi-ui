// ---nihi
// title: Collapsing Header
// description: A large title that shrinks into the app bar while scrolling, over a picture that stretches when pulled.
// category: navigation
// tags: app bar, large title, header, parallax, profile, stretch, scroll view
// use: Profile, album and article screens with a picture or a large title.
// avoid: The screen is a form or does not scroll.
// a11y: The title is one heading that stays readable at every scroll position.
// motion: Driven by the scroll position, so it never moves on its own.
// ---

import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

const BAR = 60;
/** Flutter's Curves.easeIn, the cubic bezier (0.42, 0, 1, 1), solved for x with Newton steps. */
function easeIn(x: number): number {
  'worklet';
  let t = x;
  for (let i = 0; i < 8; i++) {
    const error = 1.26 * (1 - t) ** 2 * t + 3 * (1 - t) * t * t + t ** 3 - x;
    const slope = 1.26 * (1 - t) ** 2 + 3.48 * t * (1 - t);
    if (Math.abs(error) < 1e-5 || slope < 1e-6) break;
    t = Math.min(Math.max(t - error / slope, 0), 1);
  }
  return 3 * (1 - t) * t * t + t ** 3;
}

export interface CollapsingHeaderProps {
  /** The heading. */
  title: string;
  /** Fills the open header and fades as it closes. */
  background?: ReactNode;
  /** Stays at the start of the bar, such as a back button. */
  leading?: ReactNode;
  /** Stay at the end of the bar. Each gets 48 points. */
  actions?: ReactNode[];
  /** Height at rest. Defaults to 240. */
  expandedHeight?: number;
  /** Color of the closed bar. Defaults to the theme's surface. */
  color?: string;
  /** Title color over the background. Defaults to the theme's onSurface. */
  foreground?: string;
  /** Space above the bar for the status bar, such as the safe area's top inset. Defaults to 0. */
  topInset?: number;
  /** The scrolling content below the header. */
  children: ReactNode;
}

/**
 * A scroll view with a header that collapses into a 60 point bar as it
 * scrolls. Pulling past the top stretches the picture, where the platform
 * bounces.
 *
 * ```tsx
 * <CollapsingHeader
 *   title="Night drives"
 *   background={<Image source={cover} style={StyleSheet.absoluteFill} />}
 *   leading={<BackButton />}
 *   topInset={insets.top}
 * >
 *   {songs.map((song) => <SongRow key={song.id} song={song} />)}
 * </CollapsingHeader>
 * ```
 */
export function CollapsingHeader({
  title,
  background,
  leading,
  actions = [],
  expandedHeight = 240,
  color,
  foreground,
  topInset = 0,
  children,
}: CollapsingHeaderProps) {
  const theme = useNiHiTheme();
  const y = useSharedValue(0);
  const min = topInset + BAR;
  const max = topInset + expandedHeight;
  const startEnd = leading == null ? 20 : 60;
  const endEnd = 20 + actions.length * 48;
  const titleColor = foreground ?? theme.onSurface;

  const onScroll = useAnimatedScrollHandler((event) => {
    y.value = event.contentOffset.y;
  });

  const header = useAnimatedStyle(() => ({ height: Math.max(min, max - y.value) }));
  const picture = useAnimatedStyle(() => {
    const shrink = Math.min(Math.max(y.value, 0), max - min);
    const t = shrink / (max - min);
    return { opacity: 1 - easeIn(t), transform: [{ translateY: shrink * 0.3 }] };
  });
  const box = useAnimatedStyle(() => {
    const t = Math.min(Math.max(y.value / (max - min), 0), 1);
    return {
      start: 20 + (startEnd - 20) * t,
      end: 20 + (endEnd - 20) * t,
      bottom: 18 * (1 - t),
      height: 80 + (BAR - 80) * t,
    };
  });
  const text = useAnimatedStyle(() => {
    const t = Math.min(Math.max(y.value / (max - min), 0), 1);
    const size = 36 + (19 - 36) * t;
    const boxHeight = 80 + (BAR - 80) * t;
    // From the bottom of the box to its middle, as Alignment.lerp(bottomLeft, centerLeft) does.
    return {
      fontSize: size,
      lineHeight: size * 1.25,
      letterSpacing: -1.2 + 1 * t,
      top: (boxHeight - size * 1.25) * (1 - t / 2),
      color: interpolateColor(easeIn(t), [0, 1], [titleColor, theme.onSurface]),
    };
  });
  const line = useAnimatedStyle(() => ({
    opacity: easeIn(Math.min(Math.max(y.value / (max - min), 0), 1)),
  }));

  return (
    <View style={styles.fill}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: max }}
        style={styles.fill}
      >
        {children}
      </Animated.ScrollView>
      <Animated.View
        pointerEvents="box-none"
        style={[styles.header, { backgroundColor: color ?? theme.surface }, header]}
      >
        {background != null && (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
            <Animated.View style={[StyleSheet.absoluteFill, picture]}>{background}</Animated.View>
          </View>
        )}
        <Animated.View pointerEvents="none" style={[styles.box, box]}>
          <Animated.Text
            accessibilityRole="header"
            numberOfLines={1}
            maxFontSizeMultiplier={1.5}
            style={[styles.title, text]}
          >
            {title}
          </Animated.Text>
        </Animated.View>
        <View pointerEvents="box-none" style={[styles.bar, { top: topInset }]}>
          {leading}
          <View style={styles.fill} pointerEvents="none" />
          {actions}
        </View>
        <Animated.View pointerEvents="none" style={[styles.line, { backgroundColor: theme.line }, line]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  clip: { overflow: 'hidden' },
  header: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  box: { position: 'absolute' },
  title: { position: 'absolute', left: 0, right: 0, fontWeight: '600' },
  bar: { position: 'absolute', left: 6, right: 6, height: BAR, flexDirection: 'row', alignItems: 'center' },
  line: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1 },
});
