// ---nihi
// title: Onboarding Pager
// description: Welcome pages with parallax artwork, page dots and a button that changes on the last page.
// category: navigation
// tags: onboarding, welcome, intro, walkthrough, pager, parallax
// use: Up to four pages that explain an app the first time it opens.
// avoid: You want to point at things on a real screen. Use Coach Marks.
// keys: Tab = Reaches Skip and Next | Enter or Space = Presses the focused button
// motion: Artwork moves faster than the text while swiping, which adds depth.
// ---

import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { PageDots } from './page_dots';
import { SpringButton } from './spring_button';

/** One page of an OnboardingPager. */
export interface OnboardingPage {
  /** A picture or view above the text. */
  art: ReactNode;
  /** A short headline. */
  title: string;
  /** One or two sentences. */
  text: string;
}

export interface OnboardingPagerProps {
  /** The pages. */
  pages: OnboardingPage[];
  /** Called by the last button and by skip. */
  onDone: () => void;
  /** Button text before the last page. Defaults to "Next". */
  nextLabel?: string;
  /** Button text on the last page. Defaults to "Get started". */
  doneLabel?: string;
  /** Text of the button that leaves early. Defaults to "Skip". */
  skipLabel?: string;
}

/**
 * Swipeable welcome pages. It fills its parent.
 *
 * ```tsx
 * <OnboardingPager
 *   pages={[
 *     { art: <MapArt />, title: 'Plan together', text: 'Everyone sees changes right away.' },
 *   ]}
 *   onDone={() => navigation.replace('Home')}
 * />
 * ```
 */
export function OnboardingPager({
  pages,
  onDone,
  nextLabel = 'Next',
  doneLabel = 'Get started',
  skipLabel = 'Skip',
}: OnboardingPagerProps) {
  const still = useReducedMotion();
  const scroller = useAnimatedRef<Animated.ScrollView>();
  const offset = useSharedValue(0);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const widthRef = useRef(0);
  const last = index === pages.length - 1;

  const onScroll = useAnimatedScrollHandler((event) => {
    offset.value = event.contentOffset.x;
  });
  const page = useDerivedValue(() => (width > 0 ? offset.value / width : 0));

  const go = (to: number) => {
    scroller.current?.scrollTo({ x: to * widthRef.current, animated: !still });
    setIndex(to);
  };

  return (
    <View style={styles.fill}>
      <View
        style={styles.fill}
        onLayout={(event) => {
          widthRef.current = event.nativeEvent.layout.width;
          setWidth(event.nativeEvent.layout.width);
        }}
      >
        {width > 0 && (
          <Animated.ScrollView
            ref={scroller}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
            onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / width))}
            onScrollEndDrag={(event) => {
              // Web has no momentum events; snapping ends the drag on a page.
              const x = event.nativeEvent.contentOffset.x;
              if (Math.abs(x / width - Math.round(x / width)) < 0.01) setIndex(Math.round(x / width));
            }}
            style={styles.fill}
          >
            {pages.map((p, i) => (
              <Page key={i} page={p} index={i} position={page} width={width} still={still} />
            ))}
          </Animated.ScrollView>
        )}
      </View>
      <PageDots position={page} count={pages.length} onPageChange={go} />
      <View style={styles.buttons}>
        <View style={[styles.skip, { opacity: last ? 0 : 1 }]} pointerEvents={last ? 'none' : 'auto'}>
          <SpringButton label={skipLabel} variant="ghost" onPress={last ? undefined : onDone} />
        </View>
        <View style={styles.next}>
          <SpringButton label={last ? doneLabel : nextLabel} expand onPress={() => (last ? onDone() : go(index + 1))} />
        </View>
      </View>
    </View>
  );
}

function Page({
  page,
  index,
  position,
  width,
  still,
}: {
  page: OnboardingPage;
  index: number;
  position: SharedValue<number>;
  width: number;
  still: boolean;
}) {
  const theme = useNiHiTheme();
  const art = useAnimatedStyle(() => {
    if (still) return { transform: [] };
    const offset = index - position.value;
    return {
      transform: [
        { translateX: offset * width * 0.35 },
        { scale: Math.min(Math.max(1 - Math.abs(offset) * 0.25, 0.5), 1) },
      ],
    };
  });
  return (
    <ScrollView style={{ width }} contentContainerStyle={styles.page}>
      <Animated.View style={art}>{page.art}</Animated.View>
      <View style={{ height: 24 }} />
      <Text style={[styles.title, { color: theme.onSurface }]}>{page.title}</Text>
      <View style={{ height: 10 }} />
      <Text style={[styles.text, { color: theme.muted }]}>{page.text}</Text>
      <View style={{ height: 16 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28 },
  title: { fontSize: 26, lineHeight: 26 * 1.15, letterSpacing: -0.6, fontWeight: '500', textAlign: 'center' },
  text: { fontSize: 16, lineHeight: 16 * 1.45, textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: 8, paddingTop: 12, paddingHorizontal: 20, paddingBottom: 16 },
  skip: { flex: 1, justifyContent: 'center' },
  next: { flex: 2 },
});
