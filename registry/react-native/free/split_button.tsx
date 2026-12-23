// ---nihi
// title: Split Button
// description: A main action with a chevron that opens its alternatives in a menu.
// category: buttons
// tags: split button, dropdown button, menu, alternatives, publish, merge
// use: One action is right most of the time, and the others are variations of it.
// avoid: All the actions matter equally. Use Button Group.
// keys: Tab = Moves between the action and the chevron | Enter or Space = Presses it | Escape = Closes the menu
// motion: The chevron turns over while the menu is open.
// ---

import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import type { AnchorView } from './anchored_popup';
import { PopoverMenu, type PopoverAction } from './popover_menu';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

export interface SplitButtonProps {
  /** Text of the main action. */
  label: string;
  /** Called when the main action is pressed. */
  onPress: () => void;
  /** The rows of the menu. */
  actions: PopoverAction[];
  /** What the chevron does, read by screen readers. */
  menuLabel?: string;
}

/**
 * A button joined to a menu of related actions.
 *
 * ```tsx
 * <SplitButton
 *   label="Publish"
 *   onPress={publish}
 *   actions={[
 *     { label: 'Schedule', onSelect: schedule },
 *     { label: 'Save as draft', onSelect: saveDraft },
 *   ]}
 * />
 * ```
 */
export function SplitButton({ label, onPress, actions, menuLabel = 'More options' }: SplitButtonProps) {
  const theme = useNiHiTheme();
  const anchor = useRef<AnchorView>(null);
  const [open, setOpen] = useState(false);
  const turns = useSpring(open ? 0.5 : 0, { spring: theme.bouncy });
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${turns.value * 360}deg` }] }));
  const half = { backgroundColor: theme.accent };

  return (
    <View ref={anchor} collapsable={false} style={styles.row}>
      <View style={styles.flexible}>
        <Pressable onPress={onPress} accessibilityLabel={label} radius={OUTER}>
          <View style={[styles.half, styles.main, half]}>
            <Text style={[styles.label, { color: theme.onAccent }]}>{label}</Text>
          </View>
        </Pressable>
      </View>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityLabel={menuLabel}
        accessibilityState={{ expanded: open }}
        radius={OUTER}
      >
        <View style={[styles.half, styles.chevron, half]}>
          <Animated.View style={chevron}>
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path fill={theme.onAccent} d="M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z" />
            </Svg>
          </Animated.View>
        </View>
      </Pressable>
      <PopoverMenu
        anchor={anchor}
        open={open}
        onClose={() => setOpen(false)}
        actions={actions}
        accessibilityLabel={menuLabel}
      />
    </View>
  );
}

const OUTER = 25;
const INNER = 8;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignSelf: 'center', gap: 3 },
  flexible: { flexShrink: 1 },
  half: { minHeight: 50, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  main: {
    paddingHorizontal: 22,
    paddingVertical: 8,
    borderTopStartRadius: OUTER,
    borderBottomStartRadius: OUTER,
    borderTopEndRadius: INNER,
    borderBottomEndRadius: INNER,
  },
  chevron: {
    borderTopStartRadius: INNER,
    borderBottomStartRadius: INNER,
    borderTopEndRadius: OUTER,
    borderBottomEndRadius: OUTER,
  },
  label: { fontSize: 16, lineHeight: 20, fontWeight: '500' },
});
