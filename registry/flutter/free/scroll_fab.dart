// ---nihi
// title: Scroll FAB
// description: A floating action button that folds its label away while the page scrolls down and unfolds on the way up.
// category: buttons
// tags: fab, floating action button, extended, scroll, compose, collapse
// use: One main action floats above a long list.
// avoid: The button opens several actions. Use Speed Dial.
// keys: Enter or Space = Presses the button
// a11y: The label is read even while it is folded away.
// motion: The width springs between the icon and the full label.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// An extended floating button that follows a scroll view.
///
/// Give it the same [controller] as the list it floats above.
///
/// ```dart
/// Scaffold(
///   body: ListView(controller: controller, children: messages),
///   floatingActionButton: ScrollFab(
///     controller: controller,
///     icon: Icons.edit_rounded,
///     label: 'Compose',
///     onPressed: compose,
///   ),
/// )
/// ```
class ScrollFab extends StatefulWidget {
  /// Creates a floating button.
  const ScrollFab({
    super.key,
    required this.controller,
    required this.icon,
    required this.label,
    required this.onPressed,
  });

  /// The scroll view to follow.
  final ScrollController controller;

  /// Always visible.
  final IconData icon;

  /// Visible while unfolded.
  final String label;

  /// Called when pressed.
  final VoidCallback onPressed;

  @override
  State<ScrollFab> createState() => _ScrollFabState();
}

class _ScrollFabState extends State<ScrollFab> {
  bool _open = true;

  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_follow);
  }

  @override
  void didUpdateWidget(ScrollFab oldWidget) {
    super.didUpdateWidget(oldWidget);
    oldWidget.controller.removeListener(_follow);
    widget.controller.addListener(_follow);
  }

  @override
  void dispose() {
    widget.controller.removeListener(_follow);
    super.dispose();
  }

  void _follow() {
    final position = widget.controller.position;
    final open = switch (position.userScrollDirection) {
      ScrollDirection.reverse => position.pixels < 24,
      ScrollDirection.forward => true,
      ScrollDirection.idle => _open || position.pixels < 24,
    };
    if (open != _open) setState(() => _open = open);
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Pressable(
      onTap: widget.onPressed,
      semanticLabel: widget.label,
      radius: 20,
      child: Container(
        constraints: const BoxConstraints(minHeight: 60, minWidth: 60),
        padding: const EdgeInsets.symmetric(horizontal: 18),
        decoration: BoxDecoration(
          color: theme.accent,
          borderRadius: BorderRadius.circular(20),
          boxShadow: [
            BoxShadow(
              color: theme.shadow,
              blurRadius: 20,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(widget.icon, color: theme.onAccent),
            SpringBuilder(
              value: _open ? 1 : 0,
              spring: theme.bouncy,
              builder: (context, t, child) => ClipRect(
                child: Align(
                  alignment: AlignmentDirectional.centerStart,
                  widthFactor: t.clamp(0.0, 1.1),
                  heightFactor: 1,
                  child: Opacity(opacity: t.clamp(0.0, 1.0), child: child),
                ),
              ),
              child: Padding(
                padding: const EdgeInsetsDirectional.only(start: 10, end: 4),
                child: Text(
                  widget.label,
                  softWrap: false,
                  style: TextStyle(
                    color: theme.onAccent,
                    fontSize: 16,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
