// ---nihi
// title: Inline Edit
// description: Text that becomes a field where it stands, with save and cancel sliding in beside it.
// category: inputs
// tags: inline edit, rename, title, editable, text
// use: Renaming something in place, such as a list, file or profile name.
// avoid: Several values change together. Use a form.
// keys: Enter = Saves | Escape = Restores the old text
// a11y: The text is a button that says it can be edited.
// motion: The field's background fades in while the buttons spring in.
// ---

import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';
import { SpringIconButton } from './spring_icon_button';

const glyph =
  (d: string): NiHiIcon =>
  ({ color, size }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d={d} />
    </Svg>
  );

const Check = glyph(
  'M9 16.17 5.53 12.7a.996.996 0 0 0-1.41 0c-.39.39-.39 1.02 0 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0L9 16.17z',
);
const Close = glyph(
  'M18.3 5.71a.996.996 0 0 0-1.41 0L12 10.59 7.11 5.7A.996.996 0 1 0 5.7 7.11L10.59 12 5.7 16.89a.996.996 0 1 0 1.41 1.41L12 13.41l4.89 4.89a.996.996 0 1 0 1.41-1.41L13.41 12l4.89-4.89c.38-.38.38-1.02 0-1.4z',
);
const Edit = glyph(
  'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM5.92 19H5v-.92l9.06-9.06.92.92L5.92 19zM20.71 5.63l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83a.996.996 0 0 0 0-1.41z',
);

export interface InlineEditProps {
  /** The current text. */
  value: string;
  /** Called with the trimmed text. Empty text is never saved. */
  onSave: (value: string) => void;
  /** What the text is, read by screen readers. */
  accessibilityLabel: string;
  /** Text style in both states. */
  style?: StyleProp<TextStyle>;
}

/**
 * Text that can be edited where it stands.
 *
 * ```tsx
 * <InlineEdit value={name} accessibilityLabel="List name" onSave={setName} />
 * ```
 */
export function InlineEdit({ value, onSave, accessibilityLabel, style }: InlineEditProps) {
  const theme = useNiHiTheme();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value);
  const textStyle = [styles.text, { color: theme.onSurface }, style];

  const stop = (save: boolean) => {
    const trimmed = text.trim();
    if (save && trimmed.length > 0 && trimmed !== value) onSave(trimmed);
    setEditing(false);
  };

  if (!editing) {
    return (
      <Pressable
        onPress={() => {
          setText(value);
          setEditing(true);
        }}
        accessibilityLabel={`${accessibilityLabel}: ${value}. Edit`}
        radius={12}
        scale={0.98}
      >
        <View style={styles.idle}>
          <Text style={[textStyle, styles.shrink]}>{value}</Text>
          <Edit color={theme.muted} size={18} />
        </View>
      </Pressable>
    );
  }

  return (
    <View style={styles.editing}>
      <TextInput
        value={text}
        onChangeText={setText}
        autoFocus
        selectTextOnFocus
        onSubmitEditing={() => stop(true)}
        onKeyPress={(event) => {
          if (event.nativeEvent.key === 'Escape') stop(false);
        }}
        returnKeyType="done"
        accessibilityLabel={accessibilityLabel}
        cursorColor={theme.accent}
        selectionColor={theme.accent}
        style={[textStyle, styles.input, { backgroundColor: theme.fill }]}
      />
      <PopIn delay={0}>
        <SpringIconButton icon={Check} accessibilityLabel="Save" selected onPress={() => stop(true)} />
      </PopIn>
      <PopIn delay={50}>
        <SpringIconButton icon={Close} accessibilityLabel="Cancel" onPress={() => stop(false)} />
      </PopIn>
    </View>
  );
}

/** Springs its child in from nothing when it first appears. */
function PopIn({ delay, children }: { delay: number; children: ReactNode }) {
  const theme = useNiHiTheme();
  const t = useSpring(1, { from: 0, delay, spring: theme.bouncy });
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: t.value }] }));
  return <Animated.View style={grow}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  text: { fontSize: 20, lineHeight: 26, fontWeight: '500' },
  shrink: { flexShrink: 1 },
  idle: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  editing: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: { flex: 1, paddingHorizontal: 12, paddingVertical: 11, borderRadius: 12, outlineWidth: 0 },
});
