// ---nihi
// title: Gauge
// description: A half circle with a needle that swings to its value and overshoots a little, over colored zones.
// category: charts
// tags: gauge, meter, speed, score, credit score, needle, dashboard
// use: One value with a good and a bad range, such as a credit score.
// avoid: The value has no ranges. Use Progress Ring.
// a11y: Read as the label, the value and the name of its zone.
// motion: The needle swings with a light, bouncy spring.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// A range of a [Gauge].
@immutable
class GaugeZone {
  /// Creates a zone that ends at [until].
  const GaugeZone({
    required this.until,
    required this.label,
    required this.color,
  });

  /// Where the zone ends, from 0 to 1.
  final double until;

  /// Its name, such as "Good".
  final String label;

  /// Its color.
  final Color color;
}

/// A meter with a needle.
///
/// ```dart
/// Gauge(value: 0.72, label: 'Sleep score', display: '72')
/// ```
class Gauge extends StatelessWidget {
  /// Creates a gauge.
  const Gauge({
    super.key,
    required this.value,
    required this.label,
    this.display,
    this.zones,
    this.width = 250,
  });

  /// From 0 to 1.
  final double value;

  /// What is measured.
  final String label;

  /// Text under the needle. Defaults to a percentage.
  final String? display;

  /// The ranges, in order. Defaults to low, fair and good.
  final List<GaugeZone>? zones;

  /// Total width.
  final double width;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final zones =
        this.zones ??
        [
          GaugeZone(until: 0.34, label: 'Low', color: theme.danger),
          GaugeZone(until: 0.67, label: 'Fair', color: theme.warning),
          GaugeZone(until: 1, label: 'Good', color: theme.success),
        ];
    final zone = zones.firstWhere(
      (zone) => value <= zone.until,
      orElse: () => zones.last,
    );
    final text = display ?? '${(value * 100).round()}%';
    return Semantics(
      label: label,
      value: '$text, ${zone.label}',
      excludeSemantics: true,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          SpringBuilder(
            from: 0,
            value: value.clamp(0.0, 1.0),
            spring: const SpringDescription(mass: 1, stiffness: 90, damping: 9),
            builder: (context, t, _) => CustomPaint(
              size: Size(width, width / 2 + 12),
              painter: _GaugePainter(
                t.clamp(-0.03, 1.03),
                zones,
                theme.onSurface,
                theme.surface,
              ),
            ),
          ),
          const SizedBox(height: 10),
          Text(
            text,
            style: TextStyle(
              color: theme.onSurface,
              fontSize: 34,
              height: 1.1,
              letterSpacing: -1,
              fontWeight: FontWeight.w500,
            ),
          ),
          Text(
            '$label: ${zone.label}',
            textAlign: TextAlign.center,
            style: TextStyle(color: theme.muted, fontSize: 15, height: 1.5),
          ),
        ],
      ),
    );
  }
}

class _GaugePainter extends CustomPainter {
  const _GaugePainter(this.t, this.zones, this.ink, this.surface);

  final double t;
  final List<GaugeZone> zones;
  final Color ink;
  final Color surface;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height - 12);
    const thickness = 16.0;
    final radius = size.width / 2 - thickness / 2;
    final gap = 3 / radius;
    var from = 0.0;
    for (final zone in zones) {
      canvas.drawArc(
        Rect.fromCircle(center: center, radius: radius),
        math.pi * (1 + from) + (from == 0 ? 0 : gap / 2),
        math.pi * (zone.until - from) - gap / 2,
        false,
        Paint()
          ..color = zone.color
          ..style = PaintingStyle.stroke
          ..strokeWidth = thickness,
      );
      from = zone.until;
    }
    final angle = math.pi * (1 + t);
    final tip = center + Offset.fromDirection(angle, radius - 18);
    final side = Offset.fromDirection(angle + math.pi / 2, 5);
    canvas.drawPath(
      Path()
        ..moveTo((center + side).dx, (center + side).dy)
        ..lineTo(tip.dx, tip.dy)
        ..lineTo((center - side).dx, (center - side).dy)
        ..close(),
      Paint()
        ..color = ink
        ..strokeJoin = StrokeJoin.round,
    );
    canvas.drawCircle(center, 10, Paint()..color = ink);
    canvas.drawCircle(center, 4, Paint()..color = surface);
  }

  @override
  bool shouldRepaint(_GaugePainter old) => old.t != t || old.ink != ink;
}
