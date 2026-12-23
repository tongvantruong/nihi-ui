// ---nihi
// title: Streak Flame
// description: A habit streak counter with a flame that grows and flickers as the count rises, and cools to a grey ember at zero.
// category: display
// tags: streak, habit, flame, fire, counter, gamification, days, motivation
// use: Showing how many days in a row someone kept a habit.
// avoid: Missing a day has a real cost. A flame going out can feel like a punishment.
// a11y: Reads as one element, such as "Streak, 12 days". The flame itself is decoration.
// motion: The flame springs taller with the count and flickers faster, sparks fly when it goes up, and the number rolls. Reduced motion keeps the flame still and the number plain.
// ---

import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';

import '../theme/nihi_theme.dart';
import 'rolling_number.dart';

/// A flame with a streak count under it.
///
/// ```dart
/// StreakFlame(count: habit.streak, label: 'days in a row')
/// ```
class StreakFlame extends StatefulWidget {
  /// Creates a streak flame.
  const StreakFlame({
    super.key,
    required this.count,
    this.label,
    this.semanticLabel = 'Streak',
    this.size = 120,
    this.color,
    this.coreColor,
  });

  /// The streak. 0 shows a cold ember.
  final int count;

  /// Shown under the number, such as "days in a row".
  final String? label;

  /// What the count means, read by screen readers before it.
  final String semanticLabel;

  /// Width and height of the flame.
  final double size;

  /// Outer flame color. Defaults to the theme's second series color, an
  /// orange.
  final Color? color;

  /// Inner flame color. Defaults to the theme's fourth series color, a
  /// yellow.
  final Color? coreColor;

  /// How big the flame gets for a count, from 0 to 1. It grows quickly at
  /// first, then more and more slowly.
  static double heat(int count) =>
      count <= 0 ? 0 : 0.35 + 0.65 * (1 - math.exp(-count / 12));

  @override
  State<StreakFlame> createState() => _StreakFlameState();
}

class _StreakFlameState extends State<StreakFlame>
    with TickerProviderStateMixin {
  late final Ticker _ticker;
  final ValueNotifier<double> _time = ValueNotifier(0);
  late final AnimationController _heat = AnimationController.unbounded(
    vsync: this,
    value: StreakFlame.heat(widget.count),
  );
  late final AnimationController _burst = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 650),
    value: 1,
  );
  double _offset = 0;

  bool get _still => MediaQuery.disableAnimationsOf(context);

  void _tick(Duration elapsed) =>
      _time.value = _offset + elapsed.inMicroseconds / 1e6;

  @override
  void initState() {
    super.initState();
    _ticker = createTicker(_tick);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _sync();
  }

  @override
  void didUpdateWidget(StreakFlame oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.count == widget.count) return;
    final theme = NiHiTheme.of(context);
    _heat.springTo(
      StreakFlame.heat(widget.count),
      theme.bouncy,
      animate: !_still,
    );
    if (widget.count > oldWidget.count && !_still) _burst.forward(from: 0);
    _sync();
  }

  void _sync() {
    final run = widget.count > 0 && !_still;
    if (run && !_ticker.isActive) {
      _ticker.start();
    } else if (!run && _ticker.isActive) {
      _offset = _time.value;
      _ticker.stop();
    }
    if (_still) {
      _heat.value = StreakFlame.heat(widget.count);
      _burst.value = 1;
    }
  }

  @override
  void dispose() {
    _ticker.dispose();
    _time.dispose();
    _heat.dispose();
    _burst.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final unit = widget.label == null ? '' : ' ${widget.label}';
    final number = TextStyle(
      color: widget.count == 0 ? theme.muted : theme.onSurface,
      fontSize: widget.size * 0.3,
      height: 1.1,
      fontWeight: FontWeight.w700,
      fontFeatures: const [FontFeature.tabularFigures()],
    );
    return Semantics(
      container: true,
      label: widget.semanticLabel,
      value: '${widget.count}$unit',
      liveRegion: true,
      child: ExcludeSemantics(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          spacing: 4,
          children: [
            SizedBox.square(
              dimension: widget.size,
              child: RepaintBoundary(
                child: CustomPaint(
                  painter: _FlamePainter(
                    time: _time,
                    heat: _heat,
                    burst: _burst,
                    ember: theme.track,
                    color: widget.color ?? theme.series[1],
                    core: widget.coreColor ?? theme.series[3],
                  ),
                ),
              ),
            ),
            if (_still)
              Text('${widget.count}', style: number)
            else
              RollingNumber(value: widget.count, style: number),
            if (widget.label != null)
              Text(
                widget.label!,
                textAlign: TextAlign.center,
                style: TextStyle(color: theme.muted, fontSize: 14),
              ),
          ],
        ),
      ),
    );
  }
}

class _FlamePainter extends CustomPainter {
  _FlamePainter({
    required this.time,
    required this.heat,
    required this.burst,
    required this.ember,
    required this.color,
    required this.core,
  }) : super(repaint: Listenable.merge([time, heat, burst]));

  final ValueListenable<double> time;
  final Animation<double> heat;
  final Animation<double> burst;
  final Color ember;
  final Color color;
  final Color core;

  /// A teardrop standing on a circle of radius [r] at the bottom, its tip
  /// [h] above the base and leaning by [sway].
  static Path flame(double cx, double base, double r, double h, double sway) {
    final tipX = cx + sway;
    final tipY = base - h;
    return Path()
      ..moveTo(tipX, tipY)
      ..cubicTo(
        cx + sway * 0.5 + r * 0.25,
        base - h * 0.72,
        cx + r,
        base - h * 0.5,
        cx + r,
        base - r,
      )
      ..arcToPoint(
        Offset(cx - r, base - r),
        radius: Radius.circular(r),
        largeArc: false,
      )
      ..cubicTo(
        cx - r,
        base - h * 0.5,
        cx + sway * 0.5 - r * 0.25,
        base - h * 0.72,
        tipX,
        tipY,
      )
      ..close();
  }

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width;
    final i = heat.value.clamp(0.0, 1.2);
    final t = time.value;
    final cx = s / 2;
    final base = s * 0.96;
    final r = s * 0.2 * (0.75 + 0.25 * i);
    final jitter = 1 + 0.06 * i * math.sin(t * (9 + 6 * i));
    final h = (2 * r + (s * 0.9 - 2 * r) * i) * jitter;
    final sway =
        r * i * (0.3 * math.sin(t * (5 + 4 * i)) + 0.12 * math.sin(t * 13.7));
    final warm = (i * 3).clamp(0.0, 1.0);

    if (i > 0) {
      final glow = Offset(cx, base - h * 0.4);
      canvas.drawCircle(
        glow,
        h * 0.7,
        Paint()
          ..shader = RadialGradient(
            colors: [
              color.withValues(alpha: 0.3 * warm),
              color.withValues(alpha: 0),
            ],
          ).createShader(Rect.fromCircle(center: glow, radius: h * 0.7)),
      );
    }

    canvas.drawPath(
      flame(cx, base, r, h, sway),
      Paint()..color = Color.lerp(ember, color, warm)!,
    );
    if (warm > 0) {
      canvas.drawPath(
        flame(cx, base - r * 0.15, r * 0.55, h * 0.58, sway * 1.4),
        Paint()..color = core.withValues(alpha: warm),
      );
    }

    final p = burst.value;
    if (p < 1) {
      final paint = Paint()..color = core.withValues(alpha: 1 - p);
      final from = Offset(cx, base - h * 0.55);
      for (var k = 0; k < 8; k++) {
        final angle = -math.pi / 2 + (k - 3.5) * 0.38;
        canvas.drawCircle(
          from + Offset.fromDirection(angle, s * (0.15 + 0.35 * p)),
          k.isEven ? 3 : 2,
          paint,
        );
      }
    }
  }

  @override
  bool shouldRepaint(_FlamePainter old) =>
      old.ember != ember || old.color != color || old.core != core;
}
