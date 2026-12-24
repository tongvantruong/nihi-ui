// ---nihi
// title: Question Grid
// description: A grid of numbered cells for jumping between questions, showing which are answered, flagged and current. The current cell springs up as you move.
// category: navigation
// tags: quiz, exam, test, question, navigator, jump, grid, answered, flag, progress
// use: Tests, quizzes and long forms where people jump back to a question they skipped or flagged.
// avoid: Fewer than about 5 steps. Use Step Indicator or Page Dots instead.
// keys: Tab = Moves between cells | Enter or Space = Opens that question
// a11y: Each cell reads its number and state, like "Question 3, answered, flagged", and the current one is selected.
// motion: The current cell grows a little on a bouncy spring, and the previous one settles back.
// ---

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

export interface QuestionGridProps {
  /** How many questions there are. */
  count: number;
  /** Index of the question on screen, from 0. */
  current: number;
  /** Called with the index of the tapped cell. */
  onSelect: (index: number) => void;
  /** Indexes of answered questions, drawn filled. */
  answered?: ReadonlySet<number>;
  /** Indexes of flagged questions, marked with a dot. */
  flagged?: ReadonlySet<number>;
  /** Smallest cell side. Cells stretch to fill each row. At least 44. */
  cellSize?: number;
  /** Word read before each number by screen readers. */
  label?: string;
}

const GAP = 8;
const NONE: ReadonlySet<number> = new Set();

/**
 * Numbered cells for count questions.
 *
 * ```tsx
 * <QuestionGrid count={40} current={index} answered={answered} flagged={flagged} onSelect={setIndex} />
 * ```
 */
export function QuestionGrid({
  count,
  current,
  onSelect,
  answered = NONE,
  flagged = NONE,
  cellSize = 48,
  label = 'Question',
}: QuestionGridProps) {
  const [width, setWidth] = useState(0);
  const columns = Math.max(1, Math.floor((width + GAP) / (cellSize + GAP)));
  const side = Math.max(44, width > 0 ? (width - GAP * (columns - 1)) / columns : cellSize);
  return (
    <View style={styles.grid} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {Array.from({ length: count }, (_, i) => (
        <Cell
          key={i}
          number={i + 1}
          side={side}
          current={i === current}
          answered={answered.has(i)}
          flagged={flagged.has(i)}
          label={label}
          onPress={() => onSelect(i)}
        />
      ))}
    </View>
  );
}

function Cell({
  number,
  side,
  current,
  answered,
  flagged,
  label,
  onPress,
}: {
  number: number;
  side: number;
  current: boolean;
  answered: boolean;
  flagged: boolean;
  label: string;
  onPress: () => void;
}) {
  const theme = useNiHiTheme();
  const t = useSpring(current ? 1 : 0, { spring: theme.bouncy });
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.08 * t.value }] }));
  const fill = current ? theme.accent : answered ? theme.fill : 'transparent';
  const state = [answered ? 'answered' : 'not answered', ...(flagged ? ['flagged'] : [])];
  return (
    <Animated.View style={grow}>
      <Pressable
        onPress={onPress}
        accessibilityLabel={`${label} ${number}, ${state.join(', ')}`}
        accessibilityState={{ selected: current }}
        radius={theme.radiusSmall}
      >
        <View
          style={[
            styles.cell,
            {
              width: side,
              height: side,
              borderRadius: theme.radiusSmall,
              backgroundColor: answered && !current ? 'transparent' : fill,
              borderColor: theme.track,
              borderWidth: current || answered ? 0 : 1,
            },
          ]}
        >
          {answered && !current && (
            <View
              style={[
                StyleSheet.absoluteFill,
                { borderRadius: theme.radiusSmall, backgroundColor: theme.onSurface, opacity: 0.14 },
              ]}
            />
          )}
          <Text
            allowFontScaling={false}
            style={{
              color: current ? theme.onAccent : theme.onSurface,
              fontSize: 15,
              fontWeight: answered || current ? '700' : '500',
              fontVariant: ['tabular-nums'],
            }}
          >
            {number}
          </Text>
          {flagged && <View style={[styles.flag, { backgroundColor: current ? theme.onAccent : theme.warning }]} />}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  cell: { alignItems: 'center', justifyContent: 'center' },
  flag: { position: 'absolute', top: 6, end: 6, width: 8, height: 8, borderRadius: 4 },
});
