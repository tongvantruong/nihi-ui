// ---nihi
// title: Expanding Search
// description: A search icon that springs open into a full search field with focus and keyboard, then folds back when you are done.
// category: inputs
// tags: search, field, expand, morph, header, toolbar, filter, query
// use: A header or toolbar with little room, where search is one of several actions.
// avoid: Search is the main task of the screen. Show the field open from the start.
// keys: Escape = Clears and closes the field | Enter = Submits the query
// a11y: The icon is a "Search" button. Once open, the field is a text field and the trailing button reads "Clear search" or "Close search".
// motion: Width and corner radius spring together, overshooting a little as the field opens. Reduced motion opens and closes at once.
// ---

import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';

const SEARCH =
  'M15.5 14h-.79l-.28-.27c1.2-1.4 1.82-3.31 1.48-5.34-.47-2.78-2.79-5-5.59-5.34-4.23-.52-7.79 3.04-7.27 7.27.34 2.8 2.56 5.12 5.34 5.59 2.03.34 3.94-.28 5.34-1.48l.27.28v.79l4.25 4.25c.41.41 1.08.41 1.49 0 .41-.41.41-1.08 0-1.49L15.5 14zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z';
const CLOSE =
  'M18.3 5.71a.996.996 0 0 0-1.41 0L12 10.59 7.11 5.7A.996.996 0 1 0 5.7 7.11L10.59 12 5.7 16.89a.996.996 0 1 0 1.41 1.41L12 13.41l4.89 4.89a.996.996 0 1 0 1.41-1.41L13.41 12l4.89-4.89c.38-.38.38-1.02 0-1.4z';
const CANCEL =
  'M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm4.3 14.3c-.39.39-1.02.39-1.41 0L12 13.41 9.11 16.3c-.39.39-1.02.39-1.41 0-.39-.39-.39-1.02 0-1.41L10.59 12 7.7 9.11c-.39-.39-.39-1.02 0-1.41.39-.39 1.02-.39 1.41 0L12 10.59l2.89-2.89c.39-.39 1.02-.39 1.41 0 .39.39.39 1.02 0 1.41L13.41 12l2.89 2.89c.38.38.38 1.02 0 1.41z';

export interface ExpandingSearchProps {
  /** Called with the query on every change, and with an empty text when it is cleared. */
  onChange?: (query: string) => void;
  /** Called when the keyboard's search key or Enter is pressed. */
  onSubmit?: (query: string) => void;
  /** Called when the field opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Shown in the empty field. */
  hint?: string;
  /** Label of the collapsed button, read by screen readers. */
  accessibilityLabel?: string;
  /** Height of the field and diameter of the collapsed button. */
  size?: number;
  /** Widest the open field gets when the parent allows more. */
  maxWidth?: number;
}

/**
 * A search button that morphs into a search field.
 *
 * It opens toward the start from its end edge and fills the width its parent
 * gives it. Losing focus with an empty field folds it back; with a query it
 * stays open so the results keep making sense.
 *
 * ```tsx
 * <ExpandingSearch hint="Search trips" onChange={setQuery} onSubmit={openResults} />
 * ```
 */
export function ExpandingSearch({
  onChange,
  onSubmit,
  onOpenChange,
  hint = 'Search',
  accessibilityLabel = 'Search',
  size = 48,
  maxWidth = 360,
}: ExpandingSearchProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const input = useRef<TextInputInstance>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [box, setBox] = useState(0);
  const t = useSharedValue(0);
  const available = useSharedValue(0);
  const full = Math.max(size, Math.min(box, maxWidth));

  const move = (next: boolean) => {
    t.value = still ? (next ? 1 : 0) : withSpring(next ? 1 : 0, next ? theme.bouncy : theme.snappy);
  };

  const change = (next: string) => {
    setText(next);
    onChange?.(next);
  };

  const openField = () => {
    if (open) return;
    setOpen(true);
    move(true);
    if (theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    input.current?.focus();
    onOpenChange?.(true);
  };

  const close = () => {
    if (text.length > 0) change('');
    if (!open) return;
    setOpen(false);
    input.current?.blur();
    move(false);
    onOpenChange?.(false);
  };

  const trailing = () => {
    if (!open) return openField();
    if (text.length === 0) return close();
    change('');
    input.current?.focus();
  };

  const shell = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, t.value));
    // The spring may overshoot; the parent's width is the limit, and a closing
    // overshoot squeezes the button a little.
    const width = Math.min(available.value || full, Math.max(size * 0.9, size + (full - size) * t.value));
    return { width, borderRadius: size / 2 + (theme.radiusMedium - size / 2) * p };
  });
  const fade = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, t.value)) }));
  const icon = open ? (text.length > 0 ? CANCEL : CLOSE) : SEARCH;

  return (
    <View
      style={styles.slot}
      onLayout={(event) => {
        setBox(event.nativeEvent.layout.width);
        available.value = event.nativeEvent.layout.width;
      }}
    >
      <Animated.View style={[styles.shell, { height: size, backgroundColor: theme.fill }, shell]}>
        <View style={[styles.row, { width: full, height: size }]}>
          <Animated.View style={[styles.square, { width: size, height: size }, fade]} aria-hidden>
            <Svg width={22} height={22} viewBox="0 0 24 24">
              <Path fill={theme.muted} d={SEARCH} />
            </Svg>
          </Animated.View>
          <Animated.View
            style={[styles.field, fade]}
            pointerEvents={open ? 'auto' : 'none'}
            importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
            accessibilityElementsHidden={!open}
          >
            <TextInput
              ref={input}
              value={text}
              onChangeText={change}
              onSubmitEditing={() => onSubmit?.(text)}
              onBlur={() => {
                if (text.length === 0) close();
              }}
              onKeyPress={(event) => {
                if (event.nativeEvent.key === 'Escape') close();
              }}
              placeholder={hint}
              placeholderTextColor={theme.muted}
              accessibilityLabel={hint}
              returnKeyType="search"
              enterKeyHint="search"
              cursorColor={theme.accent}
              selectionColor={theme.accent}
              style={[styles.input, { color: theme.onSurface }]}
            />
          </Animated.View>
          <Pressable
            onPress={trailing}
            radius={size / 2}
            scale={0.88}
            accessibilityLabel={!open ? accessibilityLabel : text.length > 0 ? 'Clear search' : 'Close search'}
          >
            <View style={[styles.square, { width: size, height: size }]}>
              <SwapIcon key={icon} d={icon} color={open && text.length > 0 ? theme.muted : theme.onSurface} />
            </View>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}

/** The trailing icon, popping in each time it changes, like AnimatedSwitcher. */
function SwapIcon({ d, color }: { d: string; color: string }) {
  const still = useReducedMotion();
  const t = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    t.value = still ? 1 : withTiming(1, { duration: 180 });
  }, [still, t]);
  const style = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ scale: t.value }] }));
  return (
    <Animated.View style={style}>
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path fill={color} d={d} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slot: { alignSelf: 'stretch', alignItems: 'flex-end' },
  shell: { overflow: 'hidden', alignItems: 'flex-end' },
  row: { flexDirection: 'row', alignItems: 'center' },
  square: { alignItems: 'center', justifyContent: 'center' },
  field: { flex: 1, alignSelf: 'stretch', justifyContent: 'center' },
  input: { fontSize: 16, lineHeight: 20, paddingVertical: 0, paddingHorizontal: 0, outlineWidth: 0 },
});
