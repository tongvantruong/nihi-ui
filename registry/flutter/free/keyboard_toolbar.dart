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

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// A shortcut on a [KeyboardToolbar].
@immutable
class ToolbarShortcut {
  /// Creates a shortcut.
  const ToolbarShortcut({
    required this.label,
    required this.onPressed,
    this.semanticLabel,
  });

  /// Text on the button, such as "000" or "Today".
  final String label;

  /// Called when it is tapped.
  final VoidCallback onPressed;

  /// What screen readers say, when [label] is not clear on its own.
  final String? semanticLabel;
}

/// A bar for the top of the keyboard. Put it at the bottom of the screen's
/// body, so it sits on the keyboard while one is open.
///
/// ```dart
/// KeyboardToolbar(
///   visible: MediaQuery.viewInsetsOf(context).bottom > 0,
///   shortcuts: [
///     ToolbarShortcut(label: '000', onPressed: () => append('000')),
///   ],
///   onNext: focusNextField,
/// )
/// ```
class KeyboardToolbar extends StatelessWidget {
  /// Creates a keyboard toolbar.
  const KeyboardToolbar({
    super.key,
    required this.visible,
    this.shortcuts = const [],
    this.onPrevious,
    this.onNext,
    this.onDone,
    this.doneLabel = 'Done',
  });

  /// Whether the bar is up. Usually whether the keyboard is open, measured
  /// above the Scaffold, or whether a field has focus.
  final bool visible;

  /// Buttons in the middle of the bar. They scroll if there are many.
  final List<ToolbarShortcut> shortcuts;

  /// Moves to the field before. Null hides the arrow.
  final VoidCallback? onPrevious;

  /// Moves to the field after. Null hides the arrow.
  final VoidCallback? onNext;

  /// Called by Done, after the keyboard is closed.
  final VoidCallback? onDone;

  /// Text of the Done button.
  final String doneLabel;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final still = MediaQuery.disableAnimationsOf(context);
    Widget arrow(IconData icon, String label, VoidCallback? onTap) =>
        SizedBox.square(
          dimension: 44,
          child: Pressable(
            onTap: onTap,
            semanticLabel: label,
            radius: 22,
            child: Icon(
              icon,
              size: 24,
              color: onTap == null ? theme.track : theme.onSurface,
            ),
          ),
        );
    final bar = Container(
      constraints: const BoxConstraints(minHeight: 52),
      padding: const EdgeInsets.symmetric(horizontal: 4),
      decoration: BoxDecoration(
        color: theme.surface,
        border: Border(top: BorderSide(color: theme.line)),
      ),
      child: Row(
        children: [
          if (onPrevious != null || onNext != null) ...[
            arrow(
              Icons.keyboard_arrow_up_rounded,
              'Previous field',
              onPrevious,
            ),
            arrow(Icons.keyboard_arrow_down_rounded, 'Next field', onNext),
          ],
          Expanded(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
              child: Row(
                children: [
                  for (final s in shortcuts)
                    Padding(
                      padding: const EdgeInsetsDirectional.only(end: 8),
                      child: Pressable(
                        onTap: s.onPressed,
                        semanticLabel: s.semanticLabel ?? s.label,
                        radius: 20,
                        child: Container(
                          constraints: const BoxConstraints(
                            minHeight: 40,
                            minWidth: 44,
                          ),
                          padding: const EdgeInsets.symmetric(horizontal: 14),
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: theme.fill,
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            s.label,
                            style: TextStyle(
                              color: theme.onSurface,
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
          Pressable(
            onTap: () {
              FocusManager.instance.primaryFocus?.unfocus();
              onDone?.call();
            },
            semanticLabel: '$doneLabel, closes the keyboard',
            radius: 22,
            child: Container(
              constraints: const BoxConstraints(minHeight: 44, minWidth: 44),
              padding: const EdgeInsets.symmetric(horizontal: 12),
              alignment: Alignment.center,
              child: Text(
                doneLabel,
                style: TextStyle(
                  color: theme.onSurface,
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ],
      ),
    );
    return SpringBuilder(
      value: visible ? 1 : 0,
      spring: theme.smooth,
      builder: (context, t, child) {
        final shown = still ? (visible ? 1.0 : 0.0) : t.clamp(0.0, 1.0);
        return ClipRect(
          child: Align(
            alignment: Alignment.topCenter,
            heightFactor: shown,
            child: Opacity(
              opacity: shown,
              child: Transform.translate(
                offset: Offset(0, 16 * (1 - shown)),
                child: child,
              ),
            ),
          ),
        );
      },
      child: ExcludeSemantics(excluding: !visible, child: bar),
    );
  }
}
