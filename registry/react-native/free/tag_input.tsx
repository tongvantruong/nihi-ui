// ---nihi
// title: Tag Input
// description: Turns typed words into chips that pop in, and removes them with a tap or backspace.
// category: inputs
// tags: tags, chips, input, labels, recipients, keywords, email
// use: Free-form lists such as labels, skills or recipients.
// avoid: The possible values are known. Use Choice Chips.
// keys: Enter or Comma = Adds the typed tag | Backspace = Removes the last tag when the text is empty
// a11y: Each chip is a button that says it removes the tag.
// motion: A new chip springs in at the end of the line.
// ---

import { useEffect, useRef, useState } from 'react';
import {
  Pressable as NativePressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
  type TextInputInstance,
} from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

export interface TagInputProps {
  /** The current tags. */
  tags: string[];
  /** Called with a new list when a tag is added or removed. */
  onValueChange: (tags: string[]) => void;
  /** Shown while nothing is typed. Defaults to "Add a tag". */
  hint?: string;
}

/**
 * A text field that collects tags.
 *
 * ```tsx
 * <TagInput tags={tags} hint="Add a label" onValueChange={setTags} />
 * ```
 */
export function TagInput({ tags, onValueChange, hint = 'Add a tag' }: TagInputProps) {
  const theme = useNiHiTheme();
  const input = useRef<TextInputInstance>(null);
  const [text, setText] = useState('');
  // A wrapping row stays as wide as all its items on one line, while
  // Flutter's Wrap shrinks to its widest line. So measure the right edge of
  // every item and then hug it; measure again from full width when tags change.
  const edges = useRef(new Map<string, number>());
  const [fit, setFit] = useState<number>();
  const key = tags.join('\u0000');
  useEffect(() => {
    edges.current.clear();
    setFit(undefined);
  }, [key]);
  const measure = (id: string) => (event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    edges.current.set(id, x + width);
    if (fit != null || edges.current.size < tags.length + 1) return;
    setFit(Math.ceil(Math.max(...edges.current.values())) + PADDING);
  };

  const add = (typed: string) => {
    const tag = typed.trim();
    setText('');
    if (tag.length === 0 || tags.includes(tag)) return;
    onValueChange([...tags, tag]);
  };
  const remove = (tag: string) => onValueChange(tags.filter((other) => other !== tag));

  return (
    <NativePressable
      onPress={() => input.current?.focus()}
      accessible={false}
      style={[styles.box, { width: fit, backgroundColor: theme.fill, borderRadius: theme.radiusMedium }]}
    >
      {tags.map((tag) => (
        <Chip key={tag} tag={tag} onRemove={() => remove(tag)} onLayout={measure(tag)} />
      ))}
      <TextInput
        ref={input}
        onLayout={measure('')}
        value={text}
        onChangeText={(next) => {
          if (next.endsWith(',')) add(next.slice(0, -1));
          else setText(next);
        }}
        onSubmitEditing={() => {
          add(text);
          input.current?.focus();
        }}
        submitBehavior="submit"
        onKeyPress={(event) => {
          if (event.nativeEvent.key !== 'Backspace' || text.length > 0 || tags.length === 0) return;
          remove(tags[tags.length - 1]!);
        }}
        returnKeyType="done"
        placeholder={hint}
        placeholderTextColor={theme.muted}
        accessibilityLabel={hint}
        cursorColor={theme.accent}
        selectionColor={theme.accent}
        style={[styles.input, { color: theme.onSurface }]}
      />
    </NativePressable>
  );
}

/** One tag, springing in when added and removed with a tap. */
function Chip({
  tag,
  onRemove,
  onLayout,
}: {
  tag: string;
  onRemove: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
}) {
  const theme = useNiHiTheme();
  const t = useSpring(1, { from: 0.6, spring: theme.bouncy });
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: t.value }] }));
  return (
    <Animated.View style={[styles.shrink, grow]} onLayout={onLayout}>
      <Pressable onPress={onRemove} accessibilityLabel={`Remove ${tag}`} radius={22}>
        <View style={[styles.chip, { backgroundColor: theme.accent }]}>
          <Text style={[styles.tag, { color: theme.onAccent }]}>{tag}</Text>
          <Svg width={17} height={17} viewBox="0 0 24 24">
            <Path
              fill={theme.onAccent}
              d="M18.3 5.71a.996.996 0 0 0-1.41 0L12 10.59 7.11 5.7A.996.996 0 1 0 5.7 7.11L10.59 12 5.7 16.89a.996.996 0 1 0 1.41 1.41L12 13.41l4.89 4.89a.996.996 0 1 0 1.41-1.41L13.41 12l4.89-4.89c.38-.38.38-1.02 0-1.4z"
            />
          </Svg>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const PADDING = 8;

const styles = StyleSheet.create({
  box: {
    alignSelf: 'center',
    maxWidth: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    padding: PADDING,
  },
  shrink: { flexShrink: 1 },
  chip: {
    minHeight: 44,
    paddingLeft: 16,
    paddingRight: 10,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tag: { fontSize: 15, lineHeight: 20, fontWeight: '500', flexShrink: 1 },
  input: {
    width: 170,
    maxWidth: '100%',
    fontSize: 16,
    lineHeight: 24,
    paddingHorizontal: 8,
    paddingVertical: 12,
    outlineWidth: 0,
  },
});
