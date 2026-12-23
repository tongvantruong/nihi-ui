// ---nihi
// title: Empty State
// description: A friendly placeholder for empty screens, with a gently floating icon and one clear action.
// category: display
// tags: empty, placeholder, no results, zero state, onboarding, blank
// use: A list has nothing in it yet, or a search found nothing.
// avoid: Content is still loading. Use Skeleton.
// a11y: The title is a heading, and the picture is ignored by screen readers.
// motion: The icon springs in and then stays still.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';
import 'spring_button.dart';

/// Explains an empty screen and what to do next.
///
/// ```dart
/// EmptyState(
///   icon: Icons.luggage_outlined,
///   title: 'No trips yet',
///   text: 'Trips you plan or join show up here.',
///   actionLabel: 'Plan a trip',
///   onAction: planTrip,
/// )
/// ```
class EmptyState extends StatelessWidget {
  /// Creates an empty state.
  const EmptyState({
    super.key,
    required this.icon,
    required this.title,
    this.text,
    this.actionLabel,
    this.onAction,
  });

  /// Drawn above the title.
  final IconData icon;

  /// What is missing.
  final String title;

  /// Why, or what will appear here.
  final String? text;

  /// Text of the button. No button is shown without it.
  final String? actionLabel;

  /// Called by the button.
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    Widget tile(double angle, Offset offset, double alpha, [Widget? child]) =>
        SpringBuilder(
          from: 0,
          value: 1,
          delay: Duration(milliseconds: child == null ? 90 : 0),
          spring: theme.bouncy,
          builder: (context, t, content) => Transform.translate(
            offset: offset * t,
            child: Transform.rotate(
              angle: angle * t,
              child: Transform.scale(scale: 0.7 + 0.3 * t, child: content),
            ),
          ),
          child: Container(
            width: 76,
            height: 76,
            decoration: BoxDecoration(
              color: Color.lerp(theme.surface, theme.accent, alpha),
              borderRadius: BorderRadius.circular(22),
            ),
            child: child,
          ),
        );
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        ExcludeSemantics(
          child: SizedBox(
            height: 110,
            child: Stack(
              alignment: Alignment.center,
              children: [
                tile(-0.24, const Offset(-34, 6), 0.12),
                tile(0.24, const Offset(34, 6), 0.12),
                tile(
                  0,
                  Offset.zero,
                  1,
                  Icon(icon, size: 34, color: theme.onAccent),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Semantics(
          header: true,
          child: Text(
            title,
            textAlign: TextAlign.center,
            style: TextStyle(
              color: theme.onSurface,
              fontSize: 22,
              letterSpacing: -0.4,
              fontWeight: FontWeight.w500,
            ),
          ),
        ),
        if (text != null) ...[
          const SizedBox(height: 6),
          Text(
            text!,
            textAlign: TextAlign.center,
            style: TextStyle(color: theme.muted, fontSize: 16, height: 1.4),
          ),
        ],
        if (actionLabel != null) ...[
          const SizedBox(height: 20),
          SpringButton(label: actionLabel!, onPressed: onAction),
        ],
      ],
    );
  }
}
