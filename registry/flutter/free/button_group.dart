// ---nihi
// title: Button Group
// description: Related actions in one capsule, where the pressed segment widens and its neighbors make room.
// category: buttons
// tags: button group, toolbar, segmented, actions, formatting, connected
// use: Two to five actions that belong together, such as undo and redo or text alignment.
// avoid: The buttons switch between views. Use Spring Tabs.
// keys: Arrow Left or Right = Moves between the segments | Tab = Moves into and out of the group | Enter or Space = Presses the focused one
// a11y: Every action needs a label, which is read even when only its icon is visible.
// motion: The pressed segment takes 30% more room with a spring.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// One segment of a [ButtonGroup].
@immutable
class ButtonGroupItem {
  /// Creates a segment. Pass a null [onPressed] to disable it.
  const ButtonGroupItem({
    required this.label,
    required this.onPressed,
    this.icon,
    this.selected,
  });

  /// Shown when there is no [icon], and always read by screen readers.
  final String label;

  /// Shown instead of the label.
  final IconData? icon;

  /// Whether a toggle segment is on. Null makes it a plain action.
  final bool? selected;

  /// Called when pressed.
  final VoidCallback? onPressed;
}

/// Actions joined in one capsule.
///
/// ```dart
/// ButtonGroup(
///   items: [
///     ButtonGroupItem(label: 'Undo', icon: Icons.undo, onPressed: undo),
///     ButtonGroupItem(label: 'Redo', icon: Icons.redo, onPressed: redo),
///   ],
/// )
/// ```
class ButtonGroup extends StatefulWidget {
  /// Creates a group.
  const ButtonGroup({super.key, required this.items});

  /// The segments, in reading order.
  final List<ButtonGroupItem> items;

  @override
  State<ButtonGroup> createState() => _ButtonGroupState();
}

class _ButtonGroupState extends State<ButtonGroup> {
  int? _pressed;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return ArrowKeyGroup(
      axis: Axis.horizontal,
      child: Row(
        spacing: 3,
        children: [
          for (final (i, item) in widget.items.indexed)
            SpringBuilder(
              value: _pressed == i ? 1.3 : 1,
              spring: theme.bouncy,
              builder: (context, flex, child) => Expanded(
                flex: (flex.clamp(0.5, 2.0) * 1000).round(),
                child: child!,
              ),
              child: Listener(
                onPointerDown: (_) => setState(() => _pressed = i),
                onPointerUp: (_) => setState(() => _pressed = null),
                onPointerCancel: (_) => setState(() => _pressed = null),
                child: _segment(theme, i, item),
              ),
            ),
        ],
      ),
    );
  }

  Widget _segment(NiHiTheme theme, int i, ButtonGroupItem item) {
    final on = item.selected ?? false;
    final color = on ? theme.onAccent : theme.onSurface;
    const outer = Radius.circular(24), inner = Radius.circular(8);
    return Pressable(
      onTap: item.onPressed,
      semanticLabel: item.label,
      toggled: item.selected,
      scale: 1,
      radius: 12,
      haptics: item.selected != null,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        constraints: const BoxConstraints(minHeight: 48),
        alignment: Alignment.center,
        padding: const EdgeInsets.symmetric(horizontal: 6),
        decoration: BoxDecoration(
          color: on ? theme.accent : theme.fill,
          borderRadius: BorderRadiusDirectional.horizontal(
            start: i == 0 ? outer : inner,
            end: i == widget.items.length - 1 ? outer : inner,
          ),
        ),
        child: Opacity(
          opacity: item.onPressed == null ? 0.4 : 1,
          child: item.icon != null
              ? Icon(item.icon, size: 22, color: color)
              : Text(
                  item.label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(color: color, fontWeight: FontWeight.w500),
                ),
        ),
      ),
    );
  }
}
