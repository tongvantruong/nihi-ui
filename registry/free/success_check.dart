// ---nihi
// title: Success Check
// description: A circle that bounces in and draws its check mark, for the moment something is done.
// category: feedback
// tags: success, check, done, complete, confirmation, payment, order placed
// use: The end of a payment, booking or sign-up.
// avoid: The success is routine, such as saving a setting.
// a11y: Announces its label when it appears.
// motion: The circle overshoots, the mark is drawn and one ring spreads out.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// An animated check mark.
///
/// ```dart
/// const SuccessCheck(semanticLabel: 'Payment received')
/// ```
class SuccessCheck extends StatelessWidget {
  /// Creates a check mark. It plays once when it is built.
  const SuccessCheck({
    super.key,
    required this.semanticLabel,
    this.size = 96,
    this.color,
  });

  /// What succeeded, read by screen readers.
  final String semanticLabel;

  /// Diameter.
  final double size;

  /// Defaults to [NiHiTheme.success].
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Semantics(
      liveRegion: true,
      label: semanticLabel,
      child: SpringBuilder(
        from: 0,
        value: 1,
        spring: theme.bouncy,
        builder: (context, circle, _) => SpringBuilder(
          from: 0,
          value: 1,
          delay: const Duration(milliseconds: 160),
          builder: (context, mark, _) => CustomPaint(
            size: Size.square(size),
            painter: _CheckPainter(
              circle,
              mark.clamp(0.0, 1.0),
              color ?? theme.success,
              theme.surface,
            ),
          ),
        ),
      ),
    );
  }
}

class _CheckPainter extends CustomPainter {
  const _CheckPainter(this.circle, this.mark, this.color, this.ink);

  final double circle;
  final double mark;
  final Color color;
  final Color ink;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final radius = size.width / 2;
    if (mark > 0 && mark < 1) {
      canvas.drawCircle(
        center,
        radius * (1 + 0.45 * mark),
        Paint()
          ..color = color.withValues(alpha: 0.5 * (1 - mark))
          ..style = PaintingStyle.stroke
          ..strokeWidth = 5 * (1 - mark),
      );
    }
    canvas.drawCircle(
      center,
      radius * (circle < 0 ? 0 : circle),
      Paint()..color = color,
    );
    final path = Path()
      ..moveTo(size.width * 0.3, size.height * 0.52)
      ..lineTo(size.width * 0.44, size.height * 0.66)
      ..lineTo(size.width * 0.71, size.height * 0.37);
    for (final metric in path.computeMetrics()) {
      canvas.drawPath(
        metric.extractPath(0, metric.length * mark),
        Paint()
          ..color = ink
          ..style = PaintingStyle.stroke
          ..strokeWidth = size.width * 0.08
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round,
      );
    }
  }

  @override
  bool shouldRepaint(_CheckPainter old) =>
      old.circle != circle || old.mark != mark || old.color != color;
}
