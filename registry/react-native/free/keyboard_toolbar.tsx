// ---nihi
// title: Keyboard Toolbar
// description: A bar that rides on top of the keyboard with shortcuts for the field being typed in, previous and next buttons, and Done. It slides up with the keyboard.
// category: inputs
// tags: keyboard, accessory, toolbar, input, shortcuts, done, next, previous, form, amount
// use: Forms and amount fields where a shortcut such as "000", "Today" or a common value saves typing.
// avoid: The keyboard already has the key, or the shortcuts change what was typed in ways people won't expect.
// keys: Tab = Moves between the buttons
// a11y: Every shortcut and the arrows are buttons with labels. Done closes the keyboard and says so.
// motion: Slides up and fades in on a smooth spring when the keyboard opens, and away when it closes.
// ---

import { useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

/** A shortcut on a KeyboardToolbar. */
export interface ToolbarShortcut {
  /** Text on the button, such as "000" or "Today". */
  label: string;
  /** Called when it is tapped. */
  onPress: () => void;
  /** What screen readers say, when label is not clear on its own. */
  accessibilityLabel?: string;
}

export interface KeyboardToolbarProps {
  /** Whether the bar is up: usually whether the keyboard is open, or whether a field has focus. */
  visible: boolean;
  /** Buttons in the middle of the bar. They scroll if there are many. */
  shortcuts?: ToolbarShortcut[];
  /** Moves to the field before. Leave it out to hide the arrow. */
  onPrevious?: () => void;
  /** Moves to the field after. Leave it out to hide the arrow. */
  onNext?: () => void;
  /** Called by Done, after the keyboard is closed. */
  onDone?: () => void;
  /** Text of the Done button. */
  doneLabel?: string;
}

const UP = 'M7.4 15.4 12 10.8l4.6 4.6L18 14l-6-6-6 6z';
const DOWN = 'M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z';

/**
 * A bar for the top of the keyboard. Put it at the bottom of the screen, inside a KeyboardAvoidingView,
 * so it sits on the keyboard while one is open.
 *
 * ```tsx
 * <KeyboardToolbar
 *   visible={keyboardOpen}
 *   shortcuts={[{ label: '000', onPress: () => append('000') }]}
 *   onNext={focusNextField}
 * />
 * ```
 */
export function KeyboardToolbar({
  visible,
  shortcuts = [],
  onPrevious,
  onNext,
  onDone,
  doneLabel = 'Done',
}: KeyboardToolbarProps) {
  const theme = useNiHiTheme();
  const [height, setHeight] = useState(52);
  const t = useSpring(visible ? 1 : 0, { spring: theme.smooth });
  const box = useAnimatedStyle(() => {
    const shown = Math.min(1, Math.max(0, t.value));
    return { height: height * shown, opacity: shown };
  });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: 16 * (1 - Math.min(1, Math.max(0, t.value))) }] }));
  const arrow = (d: string, label: string, onPress?: () => void) => (
    <Pressable onPress={onPress} accessibilityLabel={label} radius={22} style={styles.arrow}>
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Path d={d} fill={onPress ? theme.onSurface : theme.track} />
      </Svg>
    </Pressable>
  );
  return (
    <Animated.View style={[styles.clip, box]} aria-hidden={!visible} pointerEvents={visible ? 'auto' : 'none'}>
      <Animated.View
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        style={[styles.bar, { backgroundColor: theme.surface, borderTopColor: theme.line }, slide]}
      >
        {(onPrevious || onNext) && (
          <>
            {arrow(UP, 'Previous field', onPrevious)}
            {arrow(DOWN, 'Next field', onNext)}
          </>
        )}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          contentContainerStyle={styles.shortcuts}
          style={styles.grow}
        >
          {shortcuts.map((s) => (
            <Pressable
              key={s.label}
              onPress={s.onPress}
              accessibilityLabel={s.accessibilityLabel ?? s.label}
              radius={20}
            >
              <View style={[styles.chip, { backgroundColor: theme.fill }]}>
                <Text style={[styles.chipText, { color: theme.onSurface }]}>{s.label}</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
        <Pressable
          onPress={() => {
            Keyboard.dismiss();
            onDone?.();
          }}
          accessibilityLabel={`${doneLabel}, closes the keyboard`}
          radius={22}
          style={styles.done}
        >
          <Text style={[styles.doneText, { color: theme.onSurface }]}>{doneLabel}</Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 4,
    borderTopWidth: 1,
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  shortcuts: { paddingHorizontal: 4, paddingVertical: 4, gap: 8 },
  chip: {
    minHeight: 40,
    minWidth: 44,
    paddingHorizontal: 14,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  done: { minHeight: 44, minWidth: 44, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  doneText: { fontSize: 16, lineHeight: 21, fontWeight: '700' },
});
