// ---nihi
// title: Autocomplete Field
// description: A text field with suggestions that unfold underneath and mark the letters that match.
// category: inputs
// tags: autocomplete, typeahead, suggestions, combobox, address, city, search
// use: Long lists people know by name, such as cities, airports or contacts.
// avoid: The list is short enough to read. Use Morph Select.
// keys: Arrow Down or Up = Moves through the suggestions | Enter = Picks the marked one | Escape = Hides the list
// a11y: The number of suggestions is announced as it changes.
// motion: The list unfolds with a spring and pushes the content under it down.
// ---

import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';
import { SpringTextField } from './spring_text_field';

export interface AutocompleteFieldProps {
  /** Names the field. */
  label: string;
  /** Everything that can be suggested. */
  options: string[];
  /** Called with the picked option. */
  onSelect: (option: string) => void;
  /** The most suggestions shown at once. Defaults to 4. */
  maxSuggestions?: number;
}

/** Options containing the query, those starting with it first. */
function search(options: string[], text: string, max: number): string[] {
  const query = text.trim().toLowerCase();
  if (query.length === 0) return [];
  const starts: string[] = [];
  const contains: string[] = [];
  for (const option of options) {
    const at = option.toLowerCase().indexOf(query);
    if (at === 0) starts.push(option);
    if (at > 0) contains.push(option);
  }
  return [...starts, ...contains].slice(0, max);
}

/**
 * A text field that suggests from `options` while typing.
 *
 * ```tsx
 * <AutocompleteField label="City" options={cities} onSelect={setCity} />
 * ```
 */
export function AutocompleteField({ label, options, onSelect, maxSuggestions = 4 }: AutocompleteFieldProps) {
  const theme = useNiHiTheme();
  const [text, setText] = useState('');
  const [found, setFound] = useState<string[]>([]);
  const [marked, setMarked] = useState(0);
  // The last list stays drawn while it folds away.
  const shown = useRef<string[]>([]);
  if (found.length > 0) shown.current = found;

  const t = useSpring(found.length === 0 ? 0 : 1);
  const height = useSharedValue(0);
  const unfold = useAnimatedStyle(() => {
    const v = Math.min(1, Math.max(0, t.value));
    return { height: height.value * v, opacity: v };
  });

  useEffect(() => {
    if (found.length > 0) AccessibilityInfo.announceForAccessibility(`${found.length} suggestions`);
  }, [found.length]);

  const change = (next: string) => {
    setText(next);
    setFound(search(options, next, maxSuggestions));
    setMarked(0);
  };
  const pick = (option: string) => {
    setText(option);
    setFound([]);
    onSelect(option);
  };

  return (
    <View style={styles.column}>
      <SpringTextField
        label={label}
        value={text}
        onChange={change}
        onSubmit={() => {
          const option = found[marked];
          if (option != null) pick(option);
        }}
        onKeyPress={(event) => {
          const key = event.nativeEvent.key;
          if (key === 'ArrowDown' || key === 'ArrowUp') {
            if (found.length === 0) return;
            event.preventDefault();
            const by = key === 'ArrowDown' ? 1 : -1;
            setMarked((marked + by + found.length) % found.length);
          } else if (key === 'Escape') {
            setFound([]);
          }
        }}
      />
      <Animated.View style={[styles.clip, unfold]}>
        <View
          style={styles.list}
          onLayout={(event: LayoutChangeEvent) => {
            height.value = event.nativeEvent.layout.height;
          }}
        >
          {shown.current.map((option, i) => {
            const isMarked = found.length > 0 && i === marked;
            return (
              <Pressable
                key={option}
                onPress={found.length > 0 ? () => pick(option) : undefined}
                accessibilityLabel={option}
                accessibilityState={{ selected: isMarked }}
                radius={12}
                scale={0.98}
              >
                <View style={[styles.row, isMarked && { backgroundColor: theme.fill }]}>
                  <Match option={option} query={found.length > 0 ? text.trim() : ''} />
                </View>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>
    </View>
  );
}

/** The option, with the letters that match the query in bold. */
function Match({ option, query }: { option: string; query: string }) {
  const theme = useNiHiTheme();
  const at = query.length === 0 ? -1 : option.toLowerCase().indexOf(query.toLowerCase());
  const end = at + query.length;
  return (
    <Text style={[styles.option, { color: theme.muted }]}>
      {at < 0 || end > option.length ? (
        option
      ) : (
        <>
          {option.slice(0, at)}
          <Text style={{ color: theme.onSurface, fontWeight: '600' }}>{option.slice(at, end)}</Text>
          {option.slice(end)}
        </>
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: 'stretch' },
  clip: { overflow: 'hidden' },
  list: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 6 },
  row: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, justifyContent: 'center' },
  option: { fontSize: 16, lineHeight: 23 },
});
