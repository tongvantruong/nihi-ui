// ---nihi
// title: Progress Ring
// description: A ring that fills with a spring around a number, icon or avatar.
// category: display
// tags: progress, ring, circle, circular, goal, percent, fitness, storage
// use: One goal or quota, such as steps today or storage used.
// avoid: You compare several values. Use Activity Rings or Bar Chart.
// a11y: Read as the label with its percentage.
// motion: Fills from the top when it first appears and springs to later values.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// A round progress bar.
///
/// ```dart
/// ProgressRing(
///   value: 0.72,
///   semanticLabel: 'Steps today',
///   child: const Text('72%'),
/// )
/// ```
class ProgressRing extends StatelessWidget {
  /// Creates a ring.
  const ProgressRing({
    super.key,
    required this.value,
    required this.semanticLabel,
    this.size = 140,
    this.thickness = 14,
    this.color,
    this.child,
  });

  /// From 0 to 1.
  final double value;

  /// What is measured, read by screen readers.
  final String semanticLabel;

  /// Diameter.
  final double size;

  /// Width of the ring.
  final double thickness;

  /// Color of the filled part. Defaults to [NiHiTheme.accent].
  final Color? color;

  /// Shown in the middle.
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Semantics(
      label: semanticLabel,
      value: '${(value * 100).round()}%',
      excludeSemantics: true,
      child: SpringBuilder(
        from: 0,
        value: value.clamp(0.0, 1.0),
        spring: const SpringDescription(mass: 1, stiffness: 90, damping: 15),
        builder: (context, t, child) => CustomPaint(
          painter: _RingPainter(
            t,
            thickness,
            color ?? theme.accent,
            theme.fill,
          ),
          child: child,
        ),
        child: SizedBox.square(
          dimension: size,
          child: Padding(
            padding: EdgeInsets.all(thickness * 1.6),
            child: Center(
              child: FittedBox(fit: BoxFit.scaleDown, child: child),
            ),
          ),
        ),
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  const _RingPainter(this.t, this.thickness, this.color, this.track);

  final double t;
  final double thickness;
  final Color color;
  final Color track;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = (Offset.zero & size).deflate(thickness / 2);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = thickness
      ..strokeCap = StrokeCap.round;
    canvas.drawOval(rect, paint..color = track);
    if (t <= 0.001) return;
    canvas.drawArc(
      rect,
      -math.pi / 2,
      math.pi * 2 * math.min(t, 1),
      false,
      paint..color = color,
    );
  }

  @override
  bool shouldRepaint(_RingPainter old) =>
      old.t != t || old.color != color || old.track != track;
}
