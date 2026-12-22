// ---nihi
// title: Status Pill
// description: A short status with a colored dot whose width springs when the word changes.
// category: display
// tags: status, badge, label, tag, state, order, chip
// use: The state of an order, booking or server in a list.
// avoid: It can be tapped. Use Choice Chips.
// a11y: The word carries the meaning, and the color only supports it.
// motion: The pill resizes smoothly to fit a new word.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// What a [StatusPill] means.
enum StatusTone {
  /// Nothing special.
  neutral,

  /// Good or finished.
  success,

  /// Needs attention.
  warning,

  /// Failed or blocked.
  danger,
}

/// A small label for a state.
///
/// ```dart
/// StatusPill(label: 'Delivered', tone: StatusTone.success)
/// ```
class StatusPill extends StatelessWidget {
  /// Creates a pill.
  const StatusPill({
    super.key,
    required this.label,
    this.tone = StatusTone.neutral,
  });

  /// One or two words.
  final String label;

  /// Sets the color of the dot and background.
  final StatusTone tone;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final still = MediaQuery.disableAnimationsOf(context);
    final color = switch (tone) {
      StatusTone.neutral => theme.muted,
      StatusTone.success => theme.success,
      StatusTone.warning => theme.warning,
      StatusTone.danger => theme.danger,
    };
    return AnimatedContainer(
      duration: Duration(milliseconds: still ? 0 : 200),
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
      decoration: BoxDecoration(
        color: Color.lerp(theme.surface, color, 0.1),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: 7,
        children: [
          AnimatedContainer(
            duration: Duration(milliseconds: still ? 0 : 200),
            width: 8,
            height: 8,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
          Flexible(
            child: AnimatedSize(
              duration: Duration(milliseconds: still ? 1 : 320),
              curve: Curves.easeOutBack,
              child: Text(
                label,
                style: TextStyle(
                  color: theme.onSurface,
                  fontSize: 14,
                  height: 1.35,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
