// ---nihi
// title: Split Button
// description: A main action with a chevron that opens its alternatives in a menu.
// category: buttons
// tags: split button, dropdown button, menu, alternatives, publish, merge
// use: One action is right most of the time, and the others are variations of it.
// avoid: All the actions matter equally. Use Button Group.
// keys: Arrow Left or Right = Moves between the action and the chevron | Enter or Space = Presses it | Escape = Closes the menu
// motion: The chevron turns over while the menu is open.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'popover_menu.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// A button joined to a menu of related actions.
///
/// ```dart
/// SplitButton(
///   label: 'Publish',
///   onPressed: publish,
///   actions: [
///     PopoverAction(label: 'Schedule', onSelected: schedule),
///     PopoverAction(label: 'Save as draft', onSelected: saveDraft),
///   ],
/// )
/// ```
class SplitButton extends StatefulWidget {
  /// Creates a split button.
  const SplitButton({
    super.key,
    required this.label,
    required this.onPressed,
    required this.actions,
    this.menuLabel = 'More options',
  });

  /// Text of the main action.
  final String label;

  /// Called when the main action is pressed.
  final VoidCallback onPressed;

  /// The rows of the menu.
  final List<PopoverAction> actions;

  /// What the chevron does, read by screen readers.
  final String menuLabel;

  @override
  State<SplitButton> createState() => _SplitButtonState();
}

class _SplitButtonState extends State<SplitButton> {
  bool _open = false;

  Future<void> _show() async {
    setState(() => _open = true);
    await showPopoverMenu(
      context: context,
      actions: widget.actions,
      semanticLabel: widget.menuLabel,
    );
    if (mounted) setState(() => _open = false);
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    const outer = Radius.circular(25), inner = Radius.circular(8);
    Widget half(
      EdgeInsets padding,
      BorderRadiusDirectional radius,
      Widget child,
    ) => Container(
      constraints: const BoxConstraints(minHeight: 50, minWidth: 48),
      padding: padding,
      decoration: BoxDecoration(color: theme.accent, borderRadius: radius),
      child: Center(widthFactor: 1, heightFactor: 1, child: child),
    );
    return ArrowKeyGroup(
      axis: Axis.horizontal,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 3,
        children: [
          Flexible(
            child: Pressable(
              onTap: widget.onPressed,
              semanticLabel: widget.label,
              child: half(
                const EdgeInsets.symmetric(horizontal: 22, vertical: 8),
                const BorderRadiusDirectional.horizontal(
                  start: outer,
                  end: inner,
                ),
                Text(
                  widget.label,
                  style: TextStyle(
                    color: theme.onAccent,
                    fontSize: 16,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
            ),
          ),
          Pressable(
            onTap: _show,
            semanticLabel: widget.menuLabel,
            expanded: _open,
            child: half(
              EdgeInsets.zero,
              const BorderRadiusDirectional.horizontal(
                start: inner,
                end: outer,
              ),
              SpringBuilder(
                value: _open ? 0.5 : 0,
                spring: theme.bouncy,
                builder: (context, turns, child) =>
                    Transform.rotate(angle: turns * 6.2832, child: child),
                child: Icon(Icons.expand_more, color: theme.onAccent),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
