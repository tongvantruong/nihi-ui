// ---nihi
// title: Search Field
// description: A search pill that shrinks to make room for a cancel button on focus and clears with one tap.
// category: inputs
// tags: search, search bar, input, filter, cancel, clear, find
// use: Searching or filtering a list at the top of a screen.
// avoid: You want to jump to screens and commands. Use Command Palette.
// keys: Escape = Clears the text and leaves the field | Enter = Submits the search
// motion: Cancel slides in while the pill gets shorter.
// ---

import { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View, type LayoutChangeEvent, type TextInputInstance } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

export interface SearchFieldProps {
  /** Called on every change, and with an empty text when cleared. */
  onChange: (text: string) => void;
  /** The text, for a controlled field. Leave it out and the field keeps its own. */
  value?: string;
  /** Shown while empty, and read as the field's name. Defaults to "Search". */
  hint?: string;
  /** Text of the button that leaves the search. Defaults to "Cancel". */
  cancelLabel?: string;
  /** Called when the search key is pressed. */
  onSubmit?: (text: string) => void;
}

/**
 * A search box with a clear and a cancel button.
 *
 * ```tsx
 * <SearchField hint="Search recipes" onChange={setQuery} />
 * ```
 */
export function SearchField({ onChange, value, hint = 'Search', cancelLabel = 'Cancel', onSubmit }: SearchFieldProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const input = useRef<TextInputInstance>(null);
  const [own, setOwn] = useState('');
  const [focused, setFocused] = useState(false);
  const text = value ?? own;
  const open = focused || text.length > 0;

  const change = (next: string) => {
    if (value == null) setOwn(next);
    onChange(next);
  };
  const clear = () => change('');
  const cancel = () => {
    clear();
    input.current?.blur();
  };

  const t = useSpring(open ? 1 : 0);
  const cancelWidth = useSharedValue(0);
  const slide = useAnimatedStyle(() => {
    const v = Math.min(1, Math.max(0, t.value));
    return { width: cancelWidth.value * v, opacity: v };
  });
  const border = focused ? theme.accent : 'transparent';
  const pill = useAnimatedStyle(() => ({ borderColor: still ? border : withTiming(border, { duration: 120 }) }));

  return (
    <View style={styles.row}>
      <Animated.View style={[styles.pill, { backgroundColor: theme.fill }, pill]}>
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Path
            fill={theme.muted}
            d="M15.5 14h-.79l-.28-.27c1.2-1.4 1.82-3.31 1.48-5.34-.47-2.78-2.79-5-5.59-5.34-4.23-.52-7.79 3.04-7.27 7.27.34 2.8 2.56 5.12 5.34 5.59 2.03.34 3.94-.28 5.34-1.48l.27.28v.79l4.25 4.25c.41.41 1.08.41 1.49 0 .41-.41.41-1.08 0-1.49L15.5 14zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"
          />
        </Svg>
        <TextInput
          ref={input}
          value={text}
          onChangeText={change}
          onSubmitEditing={() => onSubmit?.(text)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyPress={(event) => {
            if (event.nativeEvent.key === 'Escape') cancel();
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
        {text.length > 0 && <ClearButton onPress={clear} color={theme.muted} />}
      </Animated.View>
      <Animated.View style={[styles.cancelClip, slide]} pointerEvents={open ? 'auto' : 'none'}>
        <View
          style={styles.cancelMeasure}
          onLayout={(event: LayoutChangeEvent) => {
            cancelWidth.value = event.nativeEvent.layout.width;
          }}
        >
          <Pressable onPress={open ? cancel : undefined} accessibilityLabel={cancelLabel}>
            <View style={styles.cancel}>
              <Text numberOfLines={1} style={[styles.cancelText, { color: theme.onSurface }]}>
                {cancelLabel}
              </Text>
            </View>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}

/** The round clear button, springing in when there is text. */
function ClearButton({ onPress, color }: { onPress: () => void; color: string }) {
  const theme = useNiHiTheme();
  const t = useSpring(1, { from: 0, spring: theme.bouncy });
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: t.value }] }));
  return (
    <Animated.View style={grow}>
      <Pressable onPress={onPress} accessibilityLabel="Clear text" radius={22}>
        <View style={styles.clear}>
          <Svg width={20} height={20} viewBox="0 0 24 24">
            <Path
              fill={color}
              d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm4.3 14.3c-.39.39-1.02.39-1.41 0L12 13.41 9.11 16.3c-.39.39-1.02.39-1.41 0-.39-.39-.39-1.02 0-1.41L10.59 12 7.7 9.11c-.39-.39-.39-1.02 0-1.41.39-.39 1.02-.39 1.41 0L12 10.59l2.89-2.89c.39-.39 1.02-.39 1.41 0 .39.39.39 1.02 0 1.41L13.41 12l2.89 2.89c.38.38.38 1.02 0 1.41z"
            />
          </Svg>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center' },
  pill: {
    flex: 1,
    minHeight: 48,
    paddingLeft: 14,
    paddingRight: 2,
    borderRadius: 24,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: { flex: 1, fontSize: 16, lineHeight: 24, paddingVertical: 13, paddingHorizontal: 0, outlineWidth: 0 },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  cancelClip: { overflow: 'hidden', alignSelf: 'stretch', justifyContent: 'center' },
  cancelMeasure: { position: 'absolute', left: 0, paddingLeft: 14 },
  cancel: { minHeight: 48, justifyContent: 'center' },
  cancelText: { fontSize: 16, lineHeight: 20, fontWeight: '500' },
});
