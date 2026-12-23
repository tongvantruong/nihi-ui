// ---nihi
// title: Todo Item
// description: A task row whose text is struck through by a line that draws itself when the task is done.
// category: selection
// tags: todo, task, checklist, strikethrough, done, list
// use: Tasks, shopping lists and onboarding checklists.
// avoid: The rows are settings rather than things to finish. Use Spring Checkbox.
// keys: Space or Enter = Marks the task as done or not done
// motion: The circle fills, then the line runs through every line of the text.
// ---

import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolateColor, runOnJS, useAnimatedReaction, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

const CHECK =
  'M9 16.17 5.53 12.7a.996.996 0 0 0-1.41 0c-.39.39-.39 1.02 0 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0L9 16.17z';

export interface TodoItemProps {
  /** The task. */
  text: string;
  /** Whether it is finished. */
  done: boolean;
  /** Called with the requested state. */
  onValueChange: (done: boolean) => void;
}

/**
 * A task that can be ticked off.
 *
 * ```tsx
 * <TodoItem text="Book the train" done={done} onValueChange={setDone} />
 * ```
 */
export function TodoItem({ text, done, onValueChange }: TodoItemProps) {
  const theme = useNiHiTheme();
  const t = useSpring(done ? 1 : 0);
  // The line runs through the text one character after another, so it follows
  // every wrapped line and the reading direction by itself.
  const characters = useMemo(() => Array.from(text), [text]);
  const [struck, setStruck] = useState(done ? characters.length : 0);
  const total = characters.length;
  useAnimatedReaction(
    () => Math.round(Math.min(1, Math.max(0, t.value)) * total),
    (now, before) => {
      if (now !== before) runOnJS(setStruck)(now);
    },
    [total],
  );

  const circle = useAnimatedStyle(() => {
    const on = Math.min(1, Math.max(0, t.value));
    return {
      backgroundColor: interpolateColor(on, [0, 1], ['transparent', theme.accent]),
      borderColor: interpolateColor(on, [0, 1], [theme.track, theme.accent]),
    };
  });
  const check = useAnimatedStyle(() => ({ transform: [{ scale: Math.min(1, Math.max(0, t.value)) }] }));
  const color = useAnimatedStyle(() => ({
    color: interpolateColor(Math.min(1, Math.max(0, t.value)), [0, 1], [theme.onSurface, theme.muted]),
  }));
  const strike = { textDecorationLine: 'line-through', textDecorationColor: theme.muted } as const;

  return (
    <Pressable
      onPress={() => onValueChange(!done)}
      accessibilityLabel={text}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      radius={theme.radiusSmall}
      scale={0.98}
      haptics
      style={styles.stretch}
    >
      <View style={styles.row}>
        <Animated.View style={[styles.circle, circle]}>
          <Animated.View style={check}>
            <Svg width={16} height={16} viewBox="0 0 24 24">
              <Path fill={theme.onAccent} d={CHECK} />
            </Svg>
          </Animated.View>
        </Animated.View>
        <Animated.Text style={[styles.text, color]}>
          {struck === 0 ? (
            text
          ) : struck >= total ? (
            <Text style={strike}>{text}</Text>
          ) : (
            <>
              <Text style={strike}>{characters.slice(0, struck).join('')}</Text>
              {characters.slice(struck).join('')}
            </>
          )}
        </Animated.Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stretch: { alignSelf: 'stretch' },
  row: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  circle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, fontSize: 17, lineHeight: 17 * 1.4 },
});
