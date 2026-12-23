// ---nihi
// title: Sparkline
// description: A tiny line without axes that draws itself and marks the latest value.
// category: charts
// tags: sparkline, trend, line, mini chart, stock, inline
// use: The direction of a value next to its number, in cards and table rows.
// avoid: People need to read values. Use Spring Line Chart.
// a11y: Read as its first, lowest, highest and latest value.
// motion: Draws from left to right once, then springs between data sets.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// A line for small spaces. It fills the space it is given.
///
/// ```dart
/// SizedBox(
///   width: 96,
///   height: 32,
///   child: Sparkline(values: lastWeek),
/// )
/// ```
class Sparkline extends StatelessWidget {
  /// Creates a line.
  const Sparkline({
    super.key,
    required this.values,
    this.color,
    this.fill = true,
  });

  /// The values, oldest first.
  final List<double> values;

  /// Line color. Defaults to [NiHiTheme.accent].
  final Color? color;

  /// Whether to shade the area under the line.
  final bool fill;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    String text(double v) => v.toStringAsFixed(v == v.roundToDouble() ? 0 : 1);
    final sorted = [...values]..sort();
    return Semantics(
      label: values.isEmpty
          ? 'No data'
          : 'Trend from ${text(values.first)} to ${text(values.last)}, '
                'lowest ${text(sorted.first)}, highest ${text(sorted.last)}',
      child: SpringBuilder(
        from: 0,
        value: 1,
        spring: const SpringDescription(mass: 1, stiffness: 50, damping: 15),
        builder: (context, t, _) => CustomPaint(
          size: Size.infinite,
          painter: _SparkPainter(
            values,
            t.clamp(0.0, 1.0),
            color ?? theme.accent,
            fill,
          ),
        ),
      ),
    );
  }
}

class _SparkPainter extends CustomPainter {
  const _SparkPainter(this.values, this.t, this.color, this.fill);

  final List<double> values;
  final double t;
  final Color color;
  final bool fill;

  @override
  void paint(Canvas canvas, Size size) {
    if (values.length < 2 || size.isEmpty) return;
    final low = values.reduce((a, b) => a < b ? a : b);
    final high = values.reduce((a, b) => a > b ? a : b);
    final span = high == low ? 1.0 : high - low;
    const inset = 5.0;
    final step = (size.width - inset * 2) / (values.length - 1);
    Offset at(int i) => Offset(
      inset + step * i,
      size.height -
          inset -
          (values[i] - low) / span * (size.height - inset * 2),
    );
    final line = Path()..moveTo(at(0).dx, at(0).dy);
    for (var i = 1; i < values.length; i++) {
      final a = at(i - 1), b = at(i), middle = (a.dx + b.dx) / 2;
      line.cubicTo(middle, a.dy, middle, b.dy, b.dx, b.dy);
    }
    canvas.save();
    canvas.clipRect(Rect.fromLTWH(0, 0, size.width * t, size.height));
    if (fill) {
      canvas.drawPath(
        Path.from(line)
          ..lineTo(at(values.length - 1).dx, size.height)
          ..lineTo(inset, size.height)
          ..close(),
        Paint()..color = color.withValues(alpha: 0.1),
      );
    }
    canvas.drawPath(
      line,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2
        ..strokeCap = StrokeCap.round,
    );
    canvas.restore();
    if (t > 0.95) {
      canvas.drawCircle(at(values.length - 1), 4, Paint()..color = color);
    }
  }

  @override
  bool shouldRepaint(_SparkPainter old) =>
      old.t != t || old.values != values || old.color != color;
}
