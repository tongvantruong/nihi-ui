// ---nihi
// title: Activity Heatmap
// description: A calendar of small squares whose shade shows how much happened each day, filling in as a wave.
// category: charts
// tags: heatmap, contributions, streak, habit, calendar, github, activity
// use: Habits, workouts or contributions over weeks and months.
// avoid: Exact numbers matter more than the pattern. Use Bar Chart.
// a11y: Read as a summary with the total and the best day. Tapping a square shows its value as text.
// motion: Squares appear diagonally from the first week to the last.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// One square per day, one column per week.
///
/// ```dart
/// ActivityHeatmap(
///   start: DateTime(2026, 9, 7),
///   values: minutesPerDay,
///   unit: 'minutes',
/// )
/// ```
class ActivityHeatmap extends StatefulWidget {
  /// Creates a heatmap.
  const ActivityHeatmap({
    super.key,
    required this.start,
    required this.values,
    this.unit = '',
    this.color,
  });

  /// Day of the first value. The first row is Monday.
  final DateTime start;

  /// One amount per day.
  final List<int> values;

  /// Follows an amount in text, such as "minutes".
  final String unit;

  /// Color of the busiest days. Defaults to the first [NiHiTheme.series].
  final Color? color;

  @override
  State<ActivityHeatmap> createState() => _ActivityHeatmapState();
}

class _ActivityHeatmapState extends State<ActivityHeatmap> {
  static const List<String> _months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', //
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  int? _picked;

  String _text(int day) {
    // Built from parts, so daylight saving never shifts a day.
    final date = DateTime(
      widget.start.year,
      widget.start.month,
      widget.start.day + day,
    );
    return '${date.day} ${_months[date.month - 1]}: '
        '${widget.values[day]} ${widget.unit}';
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final values = widget.values;
    final skipped = widget.start.weekday - 1;
    final weeks = ((values.length + skipped) / 7).ceil();
    final best = values.isEmpty ? 0 : values.reduce(math.max);
    final total = values.fold(0, (sum, value) => sum + value);
    final color = widget.color ?? theme.series.first;
    return Semantics(
      label:
          '$total ${widget.unit} in $weeks weeks'
          '${best > 0 ? ', most on ${_text(values.indexOf(best))}' : ''}',
      excludeSemantics: true,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final cell = math.min(
            22.0,
            constraints.maxWidth / math.max(weeks, 1),
          );
          return Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 12,
            children: [
              GestureDetector(
                onTapDown: (d) {
                  final day =
                      (d.localPosition.dx / cell).floor() * 7 +
                      (d.localPosition.dy / cell).floor() -
                      skipped;
                  setState(
                    () =>
                        _picked = day >= 0 && day < values.length ? day : null,
                  );
                },
                child: SpringBuilder(
                  from: 0,
                  value: 1,
                  spring: const SpringDescription(
                    mass: 1,
                    stiffness: 22,
                    damping: 9.5,
                  ),
                  builder: (context, t, _) => CustomPaint(
                    size: Size(cell * weeks, cell * 7),
                    painter: _GridPainter(
                      values: values,
                      skipped: skipped,
                      weeks: weeks,
                      best: best,
                      picked: _picked,
                      t: t,
                      color: color,
                      empty: theme.fill,
                      ink: theme.onSurface,
                    ),
                  ),
                ),
              ),
              if (_picked != null)
                Text(
                  _text(_picked!),
                  style: TextStyle(color: theme.onSurface, fontSize: 15),
                )
              else
                Wrap(
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 4,
                  children: [
                    Text(
                      'Less ',
                      style: TextStyle(color: theme.muted, fontSize: 14),
                    ),
                    for (var level = 0; level < 5; level++)
                      Container(
                        width: 13,
                        height: 13,
                        decoration: BoxDecoration(
                          color: _shade(level, color, theme.fill),
                          borderRadius: BorderRadius.circular(3.5),
                        ),
                      ),
                    Text(
                      ' More',
                      style: TextStyle(color: theme.muted, fontSize: 14),
                    ),
                  ],
                ),
            ],
          );
        },
      ),
    );
  }
}

/// Four steps of one hue, plus empty.
Color _shade(int level, Color color, Color empty) =>
    level == 0 ? empty : color.withValues(alpha: 0.1 + 0.225 * level);

class _GridPainter extends CustomPainter {
  const _GridPainter({
    required this.values,
    required this.skipped,
    required this.weeks,
    required this.best,
    required this.picked,
    required this.t,
    required this.color,
    required this.empty,
    required this.ink,
  });

  final List<int> values;
  final int skipped;
  final int weeks;
  final int best;
  final int? picked;
  final double t;
  final Color color;
  final Color empty;
  final Color ink;

  @override
  void paint(Canvas canvas, Size size) {
    final cell = size.height / 7;
    for (final (i, value) in values.indexed) {
      final week = (i + skipped) ~/ 7, day = (i + skipped) % 7;
      final turn = (week + day * 0.5) / (weeks + 3);
      final shown = ((t * 1.5 - turn) * 3).clamp(0.0, 1.0);
      if (shown == 0) continue;
      final level = value == 0 ? 0 : (value / best * 4).ceil().clamp(1, 4);
      final box = RRect.fromRectAndRadius(
        Rect.fromCenter(
          center: Offset((week + 0.5) * cell, (day + 0.5) * cell),
          width: (cell - 2) * shown,
          height: (cell - 2) * shown,
        ),
        Radius.circular(cell * 0.24),
      );
      canvas.drawRRect(box, Paint()..color = _shade(level, color, empty));
      if (i == picked) {
        canvas.drawRRect(
          box,
          Paint()
            ..color = ink
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2,
        );
      }
    }
  }

  @override
  bool shouldRepaint(_GridPainter old) => true;
}
