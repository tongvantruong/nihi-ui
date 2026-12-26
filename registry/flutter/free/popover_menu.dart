// ---nihi
// title: Popover Menu
// description: A dropdown menu of actions that springs out of its button, with icons, dividers, checks and destructive rows.
// category: overlays
// tags: menu, dropdown, popover, overflow, more, options, actions
// use: Extra actions behind a "more" button.
// avoid: People pick a value for a form. Use Morph Select. | There are only one or two actions. Show them as buttons.
// keys: Arrow Up or Down = Moves between actions | Home or End = First or last action | Letters = Jump to an action by its name | Enter or Space = Runs the focused action | Escape = Closes the menu
// a11y: The menu is announced as a new route, and focus returns to the button when it closes.
// motion: Grows out of the corner next to the button.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'anchored_popup.dart';
import 'pressable.dart';
import '../free/arrow_key_group.dart';

/// One row of a [showPopoverMenu].
@immutable
class PopoverAction {
  /// Creates an action. Pass a null [onSelected] to disable it.
  const PopoverAction({
    required this.label,
    required this.onSelected,
    this.icon,
    this.checked,
    this.destructive = false,
    this.dividerBefore = false,
  });

  /// The text of the row.
  final String label;

  /// Called after the menu closes.
  final VoidCallback? onSelected;

  /// Icon at the end of the row.
  final IconData? icon;

  /// Shows a check mark when true. Null means the row can't be checked.
  final bool? checked;

  /// Draws the row in the danger color.
  final bool destructive;

  /// Draws a line above the row.
  final bool dividerBefore;
}

/// Opens a menu next to the widget [context] belongs to.
///
/// ```dart
/// Builder(
///   builder: (context) => SpringIconButton(
///     icon: Icons.more_horiz,
///     semanticLabel: 'More',
///     onPressed: () => showPopoverMenu(
///       context: context,
///       actions: [
///         PopoverAction(label: 'Rename', onSelected: rename),
///         PopoverAction(label: 'Delete', destructive: true, onSelected: delete),
///       ],
///     ),
///   ),
/// )
/// ```
Future<void> showPopoverMenu({
  required BuildContext context,
  required List<PopoverAction> actions,
  String semanticLabel = 'Menu',
  double width = 230,
}) async {
  final action = await showAnchoredPopup<PopoverAction>(
    context: context,
    semanticLabel: semanticLabel,
    width: width,
    builder: (context) => Padding(
      padding: const EdgeInsets.all(6),
      child: ArrowKeyGroup(
        axis: Axis.vertical,
        autofocus: true,
        child: Column(
          children: [
            for (final action in actions) ...[
              if (action.dividerBefore)
                Divider(height: 13, color: NiHiTheme.of(context).line),
              _Row(action),
            ],
          ],
        ),
      ),
    ),
  );
  action?.onSelected?.call();
}

class _Row extends StatelessWidget {
  const _Row(this.action);

  final PopoverAction action;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final color = action.destructive ? theme.danger : theme.onSurface;
    return Pressable(
      onTap: action.onSelected == null
          ? null
          : () => Navigator.pop(context, action),
      semanticLabel: action.label,
      checked: action.checked,
      radius: 10,
      scale: 0.98,
      child: Container(
        constraints: const BoxConstraints(minHeight: 46),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        child: Opacity(
          opacity: action.onSelected == null ? 0.4 : 1,
          child: Row(
            spacing: 12,
            children: [
              Expanded(
                child: Text(
                  action.label,
                  style: TextStyle(color: color, fontSize: 16, height: 1.25),
                ),
              ),
              if (action.checked ?? false)
                Icon(Icons.check, size: 20, color: color)
              else if (action.icon != null)
                Icon(action.icon, size: 20, color: color),
            ],
          ),
        ),
      ),
    );
  }
}
