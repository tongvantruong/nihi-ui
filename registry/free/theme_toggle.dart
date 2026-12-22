// ---nihi
// title: Theme Toggle
// description: A sun that slides behind a shadow and becomes a moon, for switching between light and dark.
// category: buttons
// tags: dark mode, light mode, theme, sun, moon, switch, appearance
// use: Settings or a toolbar where people pick light or dark.
// avoid: You also offer "match the system". Use Spring Radio Group with three choices.
// keys: Enter or Space = Switches the theme
// motion: The rays pull in while a shadow slides over the disc.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// A button that morphs between a sun and a moon.
///
/// ```dart
/// ThemeToggle(
///   dark: mode == ThemeMode.dark,
///   onChanged: (dark) => setMode(dark ? ThemeMode.dark : ThemeMode.light),
/// )
/// ```
class ThemeToggle extends StatelessWidget {
  /// Creates a toggle.
  const ThemeToggle({
    super.key,
    required this.dark,
    required this.onChanged,
    this.semanticLabel = 'Dark mode',
    this.size = 48,
  });

  /// Whether the moon is shown.
  final bool dark;

  /// Called with the requested value.
  final ValueChanged<bool> onChanged;

  /// Read by screen readers.
  final String semanticLabel;

  /// Diameter. Keep it at 44 or more.
  final double size;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Pressable(
      onTap: () => onChanged(!dark),
      semanticLabel: semanticLabel,
      toggled: dark,
      radius: size / 2,
      scale: 0.88,
      haptics: true,
      child: SpringBuilder(
        value: dark ? 1 : 0,
        spring: theme.bouncy,
        builder: (context, t, _) => CustomPaint(
          size: Size.square(size),
          painter: _SkyPainter(t, theme.onSurface, theme.fill),
        ),
      ),
    );
  }
}

class _SkyPainter extends CustomPainter {
  const _SkyPainter(this.t, this.color, this.fill);

  final double t;
  final Color color;
  final Color fill;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final unit = size.width / 48;
    canvas.drawCircle(center, size.width / 2, Paint()..color = fill);
    final radius = (5.5 + 4 * t) * unit;
    final disc = Path()
      ..addOval(Rect.fromCircle(center: center, radius: radius));
    final shade = Path()
      ..addOval(
        Rect.fromCircle(
          center: center + Offset(20 - 14.5 * t, -14 + 9.5 * t) * unit,
          radius: 8 * unit,
        ),
      );
    canvas.drawPath(
      Path.combine(PathOperation.difference, disc, shade),
      Paint()..color = color,
    );
    final rays = (1 - t).clamp(0.0, 1.0);
    if (rays == 0) return;
    final stroke = Paint()
      ..color = color.withValues(alpha: rays)
      ..strokeWidth = 2 * unit
      ..strokeCap = StrokeCap.round;
    for (var i = 0; i < 8; i++) {
      final angle = i * math.pi / 4 + t;
      canvas.drawLine(
        center + Offset.fromDirection(angle, 9.5 * unit),
        center + Offset.fromDirection(angle, (9.5 + 2.8 * rays) * unit),
        stroke,
      );
    }
  }

  @override
  bool shouldRepaint(_SkyPainter old) =>
      old.t != t || old.color != color || old.fill != fill;
}
