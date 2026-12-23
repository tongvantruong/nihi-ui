// ---nihi
// title: Popover Menu
// description: A dropdown menu of actions that springs out of its button, with icons, dividers, checks and destructive rows.
// category: overlays
// tags: menu, dropdown, popover, overflow, more, options, actions
// use: Extra actions behind a "more" button.
// avoid: People pick a value for a form. Use Morph Select. | There are only one or two actions. Show them as buttons.
// keys: Tab or Shift Tab = Moves between actions | Enter or Space = Runs the focused action | Escape = Closes the menu
// a11y: The menu is announced as a modal, and focus returns to the button when it closes.
// motion: Grows out of the corner next to the button.
// ---

import type { RefObject } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { AnchoredPopup, type AnchorView } from './anchored_popup';
import { Pressable } from './pressable';

/** One row of a PopoverMenu. */
export interface PopoverAction {
  /** The text of the row. */
  label: string;
  /** Called after the menu closes. Leave it out to disable the row. */
  onSelect?: () => void;
  /** Icon at the end of the row. */
  icon?: NiHiIcon;
  /** Shows a check mark when true. Leave it out when the row can't be checked. */
  checked?: boolean;
  /** Draws the row in the danger color. */
  destructive?: boolean;
  /** Draws a line above the row. */
  dividerBefore?: boolean;
}

export interface PopoverMenuProps {
  /** The view to open next to, usually the button that opens it. */
  anchor: RefObject<AnchorView | null>;
  /** Whether the menu is shown. */
  open: boolean;
  /** Called when the menu closes, after a choice or a tap outside. Set `open` to false in it. */
  onClose: () => void;
  /** The rows. */
  actions: PopoverAction[];
  /** What the menu is, read by screen readers. */
  accessibilityLabel?: string;
  /** Width of the menu. */
  width?: number;
}

/**
 * A menu next to `anchor`. Choosing a row closes the menu, then runs the row's
 * `onSelect`.
 *
 * ```tsx
 * const anchor = useRef<AnchorView>(null);
 * const [open, setOpen] = useState(false);
 *
 * <View ref={anchor} collapsable={false}>
 *   <SpringIconButton icon={More} accessibilityLabel="More" onPress={() => setOpen(true)} />
 * </View>
 * <PopoverMenu
 *   anchor={anchor}
 *   open={open}
 *   onClose={() => setOpen(false)}
 *   actions={[
 *     { label: 'Rename', onSelect: rename },
 *     { label: 'Delete', destructive: true, onSelect: remove },
 *   ]}
 * />
 * ```
 */
export function PopoverMenu({
  anchor,
  open,
  onClose,
  actions,
  accessibilityLabel = 'Menu',
  width = 230,
}: PopoverMenuProps) {
  const theme = useNiHiTheme();
  return (
    <AnchoredPopup anchor={anchor} open={open} onClose={onClose} accessibilityLabel={accessibilityLabel} width={width}>
      <View style={styles.list}>
        {actions.map((action, i) => (
          <View key={`${i}-${action.label}`}>
            {action.dividerBefore && <View style={[styles.divider, { backgroundColor: theme.line }]} />}
            <PopoverRow
              action={action}
              onPress={
                action.onSelect
                  ? () => {
                      onClose();
                      action.onSelect?.();
                    }
                  : undefined
              }
            />
          </View>
        ))}
      </View>
    </AnchoredPopup>
  );
}

/** Material's check icon. */
const Check: NiHiIcon = ({ color, size }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path fill={color} d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
  </Svg>
);

/** A menu row, shared with Context Menu. */
export function PopoverRow({ action, onPress }: { action: PopoverAction; onPress?: () => void }) {
  const theme = useNiHiTheme();
  const color = action.destructive ? theme.danger : theme.onSurface;
  const Icon = action.checked ? Check : action.icon;
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={action.label}
      accessibilityRole={action.checked == null ? 'menuitem' : 'checkbox'}
      accessibilityState={action.checked == null ? undefined : { checked: action.checked }}
      radius={10}
      scale={0.98}
    >
      <View style={[styles.row, { opacity: onPress ? 1 : 0.4 }]}>
        <Text style={[styles.label, { color }]}>{action.label}</Text>
        {Icon && <Icon color={color} size={20} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { padding: 6 },
  // Flutter's Divider(height: 13): a hairline in the middle of 13 points.
  divider: { height: 1, marginVertical: 6 },
  row: {
    minHeight: 46,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  label: { flex: 1, fontSize: 16, lineHeight: 20 },
});
