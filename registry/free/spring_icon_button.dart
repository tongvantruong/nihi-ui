// ---nihi
// title: Icon Button
// description: A round icon button that can switch between two icons with a small spring turn.
// category: buttons
// tags: icon button, toggle, bookmark, mute, favorite, toolbar
// use: A well-known action in a toolbar or on a card, such as bookmark or mute.
// avoid: The icon alone does not explain the action. Use Spring Button with a label.
// keys: Enter or Space = Presses the button
// a11y: The label is required, because an icon says nothing to a screen reader.
// motion: The new icon turns and grows into place while the old one leaves.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// A 48 pixel round button with one icon, or two when it is a toggle.
///
/// ```dart
/// SpringIconButton(
///   icon: Icons.bookmark_border,
///   selectedIcon: Icons.bookmark,
///   selected: saved,
///   semanticLabel: 'Save article',
///   onPressed: () => setState(() => saved = !saved),
/// )
/// ```
class SpringIconButton extends StatelessWidget {
  /// Creates an icon button. Pass a null [onPressed] to disable it.
  const SpringIconButton({
    super.key,
    required this.icon,
    required this.semanticLabel,
    required this.onPressed,
    this.selectedIcon,
    this.selected,
    this.filled = true,
    this.size = 48,
  });

  /// The icon, or the icon while not [selected].
  final IconData icon;

  /// The icon while [selected]. Defaults to [icon].
  final IconData? selectedIcon;

  /// Whether a toggle is on. Null makes it a plain button.
  final bool? selected;

  /// What the button does, read by screen readers.
  final String semanticLabel;

  /// Called when pressed. Null disables the button.
  final VoidCallback? onPressed;

  /// Whether to draw a quiet circle behind the icon.
  final bool filled;

  /// Diameter. Keep it at 44 or more.
  final double size;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final on = selected ?? false;
    return Pressable(
      onTap: onPressed,
      semanticLabel: semanticLabel,
      toggled: selected,
      radius: size / 2,
      scale: 0.88,
      haptics: selected != null,
      child: SpringBuilder(
        value: on ? 1 : 0,
        spring: theme.bouncy,
        builder: (context, t, _) {
          final mix = t.clamp(0.0, 1.0);
          final color = Color.lerp(theme.onSurface, theme.onAccent, mix)!;
          Widget glyph(IconData data, double shown, double turn) => Opacity(
            opacity: shown.clamp(0.0, 1.0),
            child: Transform.rotate(
              angle: turn,
              child: Transform.scale(
                scale: 0.4 + 0.6 * shown,
                child: Icon(data, size: size * 0.48, color: color),
              ),
            ),
          );
          return Opacity(
            opacity: onPressed == null ? 0.4 : 1,
            child: Container(
              width: size,
              height: size,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Color.lerp(
                  filled ? theme.fill : theme.fill.withValues(alpha: 0),
                  theme.accent,
                  mix,
                ),
              ),
              child: selectedIcon == null
                  ? glyph(icon, 1, 0)
                  : Stack(
                      children: [
                        glyph(icon, 1 - t, t * 1.2),
                        glyph(selectedIcon!, t, (t - 1) * 1.2),
                      ],
                    ),
            ),
          );
        },
      ),
    );
  }
}
