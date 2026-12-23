// ---nihi
// title: Pull to Refresh
// description: Pulling a list stretches a drop that lets go and spins while new content loads.
// category: lists
// tags: refresh, pull, reload, feed, list, loading, indicator
// use: Feeds and inboxes that change while they are open.
// avoid: The content updates by itself, or the page doesn't scroll.
// a11y: Offer a refresh button as well, because pulling is hard with a screen reader or keyboard.
// motion: The ring follows the pull, snaps when it is far enough and springs away when loading ends.
// ---

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const RING = 32;

export interface PullToRefreshProps {
  /** Loads new content. The ring spins until the promise settles. */
  onRefresh: () => Promise<void>;
  /** The scrolling content. */
  children: ReactNode;
  /** How far to pull before letting go refreshes. Defaults to 84. */
  triggerDistance?: number;
}

/**
 * A vertical scroll view that refreshes when it is pulled down from the top.
 * It fills its parent.
 *
 * ```tsx
 * <PullToRefresh onRefresh={() => feed.reload()}>
 *   {posts.map((post) => <PostRow key={post.id} post={post} />)}
 * </PullToRefresh>
 * ```
 */
export function PullToRefresh({ onRefresh, children, triggerDistance = 84 }: PullToRefreshProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const pull = useSharedValue(0);
  const turn = useSharedValue(0);
  const atTop = useSharedValue(true);
  const last = useSharedValue(0);
  const armed = useSharedValue(false);
  const busyValue = useSharedValue(false);
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);

  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );

  const springTo = (target: number) => {
    pull.value = still ? target : withSpring(target, theme.smooth);
  };

  const arm = () => {
    if (theme.haptics && Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const refresh = async () => {
    setBusy(true);
    busyValue.value = true;
    AccessibilityInfo.announceForAccessibility('Refreshing');
    springTo(triggerDistance * 0.75);
    if (!still) {
      turn.value = 0;
      turn.value = withRepeat(withTiming(1, { duration: 850, easing: Easing.linear }), -1);
    }
    try {
      await onRefresh();
    } finally {
      if (mounted.current) {
        cancelAnimation(turn);
        turn.value = 0;
        busyValue.value = false;
        setBusy(false);
        springTo(0);
      }
    }
  };

  const release = (refreshes: boolean) => {
    if (refreshes) void refresh();
    else springTo(0);
  };

  const pan = usePanGesture({
    enabled: !busy,
    activeOffsetY: 10,
    failOffsetY: -10,
    failOffsetX: [-20, 20],
    onActivate: (event) => {
      'worklet';
      last.value = event.translationY;
    },
    onUpdate: (event) => {
      'worklet';
      const delta = event.translationY - last.value;
      last.value = event.translationY;
      if (!atTop.value || busyValue.value) return;
      if (delta > 0) {
        // Pulling gets harder the further it goes.
        pull.value += delta * (0.6 / (1 + pull.value / triggerDistance));
      } else {
        pull.value = Math.max(0, pull.value + delta);
      }
      const now = pull.value >= triggerDistance * 0.8;
      if (now && !armed.value) runOnJS(arm)();
      armed.value = now;
    },
    onFinalize: () => {
      'worklet';
      if (busyValue.value || pull.value <= 0) return;
      const refreshes = armed.value;
      armed.value = false;
      runOnJS(release)(refreshes);
    },
  });

  const content = useAnimatedStyle(() => ({ transform: [{ translateY: Math.max(0, pull.value) }] }));
  const ring = useAnimatedStyle(() => ({
    top: Math.max(0, pull.value) / 2 - RING / 2,
    opacity: pull.value < 10 ? 0 : 1,
  }));
  const arc = useAnimatedProps(() => {
    const height = Math.max(0, pull.value);
    const progress = Math.min(Math.max(height / triggerDistance / 0.8, 0), 1);
    const radius = Math.min(13, height / 3);
    const start = -Math.PI / 2 + turn.value * Math.PI * 2;
    // Never quite a full circle, so the path has two distinct ends.
    const sweep = Math.min(Math.PI * 2 * (busyValue.value ? 0.7 : progress * 0.92), Math.PI * 2 - 0.001);
    const c = RING / 2;
    const x0 = c + radius * Math.cos(start);
    const y0 = c + radius * Math.sin(start);
    const x1 = c + radius * Math.cos(start + sweep);
    const y1 = c + radius * Math.sin(start + sweep);
    return {
      d: sweep <= 0 ? '' : `M${x0} ${y0}A${radius} ${radius} 0 ${sweep > Math.PI ? 1 : 0} 1 ${x1} ${y1}`,
      strokeOpacity: 0.3 + 0.7 * progress,
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.fill}>
        <Animated.View style={[styles.fill, content]}>
          <ScrollView
            style={styles.fill}
            bounces={false}
            overScrollMode="never"
            scrollEventThrottle={16}
            onScroll={(event) => {
              atTop.value = event.nativeEvent.contentOffset.y <= 0;
            }}
          >
            {children}
          </ScrollView>
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          accessibilityLiveRegion={busy ? 'polite' : 'none'}
          accessibilityLabel={busy ? 'Refreshing' : undefined}
          style={[styles.ring, ring]}
        >
          <Svg width={RING} height={RING}>
            <AnimatedPath animatedProps={arc} stroke={theme.accent} strokeWidth={3} strokeLinecap="round" fill="none" />
          </Svg>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  ring: { position: 'absolute', left: 0, right: 0, height: RING, alignItems: 'center' },
});
