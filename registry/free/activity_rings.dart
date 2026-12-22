// ---nihi
// title: Activity Rings
// description: Up to three nested rings that race to their goals and keep going past 100%.
// category: charts
// tags: rings, fitness, goals, health, watch, move, exercise, progress
// use: Two or three daily goals side by side.
// avoid: There is one goal. Use Progress Ring.
// a11y: The legend shows each goal's name and percentage as text.
// motion: Rings start one after another and settle with a small overshoot.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// Nested progress rings with a legend.
///
/// ```dart
/// ActivityRings(goals: const {'Move': 0.82, 'Exercise': 1.1, 'Stand': 0.5})
/// ```
class ActivityRings extends StatelessWidget {
  /// Creates the rings.
  const ActivityRings({
    super.key,
    required this.goals,
    this.colors,
    this.size = 180,
  });

  /// Progress by name, where 1 means reached. The first ring is outermost.
  final Map<String, double> goals;

  /// Ring colors. Defaults to [NiHiTheme.series].
  final List<Color>? colors;

  /// Diameter.
  final double size;

  @override
  Widget build(BuildContext context) {
    assert(goals.length <= 3, 'More than three rings are hard to compare.');
    final theme = NiHiTheme.of(context);
    final colors = this.colors ?? theme.series;
    final entries = goals.entries.toList();
    return Wrap(
      alignment: WrapAlignment.center,
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: 28,
      runSpacing: 16,
      children: [
        ExcludeSemantics(
          child: SizedBox.square(
            dimension: size,
            child: Stack(
              fit: StackFit.expand,
              children: [
                for (final (i, entry) in entries.indexed)
                  SpringBuilder(
                    from: 0,
                    value: entry.value,
                    delay: Duration(milliseconds: 120 * i),
                    spring: const SpringDescription(
                      mass: 1,
                      stiffness: 50,
                      damping: 11,
                    ),
                    builder: (context, t, _) => CustomPaint(
                      painter: _RingPainter(t, i, colors[i], theme.surface),
                    ),
                  ),
              ],
            ),
          ),
        ),
        MergeSemantics(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 10,
            children: [
              for (final (i, entry) in entries.indexed)
                Row(
                  mainAxisSize: MainAxisSize.min,
                  spacing: 10,
                  children: [
                    Container(
                      width: 12,
                      height: 12,
                      decoration: BoxDecoration(
                        color: colors[i],
                        shape: BoxShape.circle,
                      ),
                    ),
                    Flexible(
                      child: Text(
                        '${entry.key} ${(entry.value * 100).round()}%',
                        style: TextStyle(color: theme.onSurface, fontSize: 16),
                      ),
                    ),
                  ],
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class _RingPainter extends CustomPainter {
  const _RingPainter(this.t, this.index, this.color, this.surface);

  final double t;
  final int index;
  final Color color;
  final Color surface;

  @override
  void paint(Canvas canvas, Size size) {
    final width = size.width * 0.115;
    final center = size.center(Offset.zero);
    final radius = size.width / 2 - width / 2 - index * (width + 3);
    final rect = Rect.fromCircle(center: center, radius: radius);
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = width
      ..strokeCap = StrokeCap.round;
    canvas.drawCircle(
      center,
      radius,
      paint..color = color.withValues(alpha: 0.18),
    );
    if (t <= 0.002) return;
    canvas.drawArc(
      rect,
      -math.pi / 2,
      math.pi * 2 * math.min(t, 0.9999),
      false,
      paint..color = color,
    );
    if (t <= 1) return;
    // Past the goal, an outlined cap keeps the overlap visible.
    final cap =
        center + Offset.fromDirection(-math.pi / 2 + math.pi * 2 * t, radius);
    canvas.drawCircle(cap, width / 2 + 2, Paint()..color = surface);
    canvas.drawArc(
      rect,
      -math.pi / 2,
      math.pi * 2 * (t - 1),
      false,
      paint..color = color,
    );
  }

  @override
  bool shouldRepaint(_RingPainter old) =>
      old.t != t || old.color != color || old.surface != surface;
}
