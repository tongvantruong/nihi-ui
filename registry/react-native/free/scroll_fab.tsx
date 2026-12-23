// ---nihi
// title: Scroll FAB
// description: A floating action button that folds its label away while the page scrolls down and unfolds on the way up.
// category: buttons
// tags: fab, floating action button, extended, scroll, compose, collapse
// use: One main action floats above a long list.
// avoid: The button opens several actions. Use Speed Dial.
// keys: Enter or Space = Presses the button
// a11y: The label is read even while it is folded away.
// motion: The width springs between the icon and the full label.
// ---

import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

/**
 * Follows a scroll view for a ScrollFab: pass `onScroll` to the list and
 * `extended` to the button.
 */
export function useScrollFab() {
  const [extended, setExtended] = useState(true);
  const last = useRef(0);
  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = event.nativeEvent.contentOffset.y;
    const delta = y - last.current;
    last.current = y;
    if (delta > 0) setExtended(y < 24);
    else if (delta < 0) setExtended(true);
  }, []);
  return { extended, onScroll };
}

export interface ScrollFabProps {
  /** Always visible. */
  icon: NiHiIcon;
  /** Visible while unfolded. */
  label: string;
  /** Called when pressed. */
  onPress: () => void;
  /** Whether the label shows. Pass `extended` from useScrollFab. */
  extended?: boolean;
}

/**
 * An extended floating button that follows a scroll view.
 *
 * ```tsx
 * const fab = useScrollFab();
 *
 * <ScrollView onScroll={fab.onScroll} scrollEventThrottle={16}>{messages}</ScrollView>
 * <View style={{ position: 'absolute', right: 16, bottom: 16 }}>
 *   <ScrollFab extended={fab.extended} icon={Edit} label="Compose" onPress={compose} />
 * </View>
 * ```
 */
export function ScrollFab({ icon: Icon, label, onPress, extended = true }: ScrollFabProps) {
  const theme = useNiHiTheme();
  const [natural, setNatural] = useState(0);
  const t = useSpring(extended ? 1 : 0, { spring: theme.bouncy });

  const clip = useAnimatedStyle(() => (natural === 0 ? {} : { width: natural * Math.min(1.1, Math.max(0, t.value)) }));
  const fade = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, t.value)) }));
  const text = (
    <Text style={[styles.label, { color: theme.onAccent }]} numberOfLines={1}>
      {label}
    </Text>
  );

  return (
    <Pressable onPress={onPress} accessibilityLabel={label} radius={20}>
      <View style={[styles.body, { backgroundColor: theme.accent, boxShadow: `0px 8px 20px ${theme.shadow}` }]}>
        <Icon color={theme.onAccent} size={24} />
        <Animated.View style={[styles.clip, clip]}>
          {/* Measures the label at its natural width. */}
          <View style={styles.measure} pointerEvents="none" aria-hidden>
            <View style={styles.padding} onLayout={(e) => setNatural(e.nativeEvent.layout.width)}>
              {text}
            </View>
          </View>
          <Animated.View style={[styles.padding, natural === 0 ? null : styles.pinned, fade]}>{text}</Animated.View>
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: {
    minHeight: 60,
    minWidth: 60,
    paddingHorizontal: 18,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clip: { overflow: 'hidden', alignSelf: 'stretch', justifyContent: 'center' },
  measure: { position: 'absolute', top: 0, left: 0, width: 1000, flexDirection: 'row', opacity: 0 },
  padding: { paddingStart: 10, paddingEnd: 4 },
  pinned: { position: 'absolute', start: 0 },
  label: { fontSize: 16, lineHeight: 20, fontWeight: '500' },
});
