// ---nihi
// title: Fireworks
// description: Rockets that climb, burst into sparks and fall away under gravity, fired on demand or on their own.
// category: effects
// tags: fireworks, new year, tet, celebrate, countdown, party, particles, holiday
// use: A New Year countdown, a Tết greeting or a big win.
// avoid: The moment happens every day.
// a11y: Decoration only. It is hidden from screen readers and skipped with reduced motion.
// motion: Sparks slow down in the air, fall, twinkle and fade, all drawn in one pass.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';

/// Launches rockets in the [Fireworks] it is attached to.
class FireworksController extends ChangeNotifier {
  /// Launches one rocket.
  void launch() => notifyListeners();
}

/// Draws fireworks over [child].
///
/// ```dart
/// Fireworks(
///   autoLaunch: true,
///   child: const NewYearScreen(),
/// )
/// ```
class Fireworks extends StatefulWidget {
  /// Creates a fireworks layer.
  const Fireworks({
    super.key,
    required this.child,
    this.controller,
    this.autoLaunch = false,
    this.colors = const [
      Color(0xFFFFD34E),
      Color(0xFFFF4D4D),
      Color(0xFFFF8A3D),
      Color(0xFFFFF1C1),
      Color(0xFF6FE3FF),
    ],
  });

  /// The content underneath.
  final Widget child;

  /// Launches rockets when asked.
  final FireworksController? controller;

  /// Whether rockets keep going up on their own, about one a second.
  final bool autoLaunch;

  /// Spark colors. Each burst takes one, with a little of another.
  final List<Color> colors;

  @override
  State<Fireworks> createState() => _FireworksState();
}

class _Burst {
  _Burst(math.Random random, this.start, int colors)
    : x = 0.15 + random.nextDouble() * 0.7,
      peak = 0.15 + random.nextDouble() * 0.3,
      color = random.nextInt(colors),
      accent = random.nextInt(colors),
      sparks = List.generate(
        72,
        (i) => (
          angle: i / 72 * math.pi * 2 + random.nextDouble() * 0.1,
          speed: 90 + random.nextDouble() * 80,
          twinkle: random.nextDouble() * 20,
        ),
      );

  /// Seconds since the layer started.
  final double start;

  /// Where it bursts, as shares of the width and height.
  final double x;
  final double peak;
  final int color;
  final int accent;
  final List<({double angle, double speed, double twinkle})> sparks;

  static const double climb = 0.9;
  static const double life = climb + 2.2;
}

class _FireworksState extends State<Fireworks>
    with SingleTickerProviderStateMixin {
  late final Ticker _ticker = createTicker(_tick);
  final ValueNotifier<double> _seconds = ValueNotifier(0);
  final List<_Burst> _bursts = [];
  final math.Random _random = math.Random();
  double _offset = 0;
  double _nextAuto = 0.2;

  @override
  void initState() {
    super.initState();
    widget.controller?.addListener(_launch);
  }

  @override
  void didUpdateWidget(Fireworks oldWidget) {
    super.didUpdateWidget(oldWidget);
    oldWidget.controller?.removeListener(_launch);
    widget.controller?.addListener(_launch);
    _wake();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _wake();
  }

  bool get _still => MediaQuery.disableAnimationsOf(context);

  void _wake() {
    if (_still) {
      _bursts.clear();
      if (_ticker.isActive) {
        _offset = _seconds.value;
        _ticker.stop();
      }
      return;
    }
    if (!_ticker.isActive && (widget.autoLaunch || _bursts.isNotEmpty)) {
      _nextAuto = _seconds.value + 0.2;
      _ticker.start();
    }
  }

  void _launch() {
    if (!mounted || _still || widget.colors.isEmpty) return;
    _bursts.add(_Burst(_random, _seconds.value, widget.colors.length));
    _wake();
  }

  void _tick(Duration elapsed) {
    final now = _offset + elapsed.inMicroseconds / 1e6;
    _bursts.removeWhere((burst) => now - burst.start > _Burst.life);
    if (widget.autoLaunch && now >= _nextAuto) {
      _bursts.add(_Burst(_random, now, widget.colors.length));
      _nextAuto = now + 0.6 + _random.nextDouble() * 0.8;
    }
    _seconds.value = now;
    if (_bursts.isEmpty && !widget.autoLaunch) {
      _offset = now;
      _ticker.stop();
    }
  }

  @override
  void dispose() {
    widget.controller?.removeListener(_launch);
    _ticker.dispose();
    _seconds.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.passthrough,
    children: [
      widget.child,
      Positioned.fill(
        child: IgnorePointer(
          child: ExcludeSemantics(
            child: RepaintBoundary(
              child: CustomPaint(
                painter: _FireworksPainter(_bursts, _seconds, widget.colors),
              ),
            ),
          ),
        ),
      ),
    ],
  );
}

class _FireworksPainter extends CustomPainter {
  _FireworksPainter(this.bursts, this.seconds, this.colors)
    : super(repaint: seconds);

  final List<_Burst> bursts;
  final ValueNotifier<double> seconds;
  final List<Color> colors;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty || colors.isEmpty) return;
    canvas.clipRect(Offset.zero & size);
    final now = seconds.value;
    final glow = Paint()
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 3);
    final core = Paint();
    final trail = Paint()
      ..strokeCap = StrokeCap.round
      ..strokeWidth = 2;
    for (final burst in bursts) {
      final age = now - burst.start;
      final top = Offset(burst.x * size.width, burst.peak * size.height);
      final main = colors[burst.color % colors.length];
      final accent = colors[burst.accent % colors.length];
      if (age < _Burst.climb) {
        // The rocket slows as it climbs.
        final t = Curves.easeOutCubic.transform(age / _Burst.climb);
        final from = Offset(top.dx + 20, size.height + 10);
        final at = Offset.lerp(from, top, t)!;
        final tail = Offset.lerp(from, top, math.max(0, t - 0.08))!;
        trail.shader = LinearGradient(
          colors: [main.withValues(alpha: 0), main],
        ).createShader(Rect.fromPoints(tail, at));
        canvas.drawLine(tail, at, trail);
        core.color = const Color(0xFFFFFFFF);
        canvas.drawCircle(at, 2, core);
        continue;
      }
      final t = age - _Burst.climb;
      final fade = (1 - t / (_Burst.life - _Burst.climb)).clamp(0.0, 1.0);
      // Air slows the sparks while gravity pulls them down.
      const drag = 1.8;
      final out = (1 - math.exp(-drag * t)) / drag;
      final fall = 38 * t * t;
      if (t < 0.18) {
        glow.color = main.withValues(alpha: 0.5 * (1 - t / 0.18));
        canvas.drawCircle(top, 50 * (t / 0.18), glow);
      }
      for (final (i, spark) in burst.sparks.indexed) {
        final at =
            top +
            Offset.fromDirection(spark.angle, spark.speed * out * 1.8) +
            Offset(0, fall);
        final twinkle = 0.65 + 0.35 * math.sin(t * 18 + spark.twinkle);
        final color = i % 5 == 0 ? accent : main;
        final alpha = fade * twinkle;
        glow.color = color.withValues(alpha: 0.6 * alpha);
        canvas.drawCircle(at, 5, glow);
        core.color = Color.lerp(
          color,
          const Color(0xFFFFFFFF),
          0.35,
        )!.withValues(alpha: alpha);
        canvas.drawCircle(at, 2.1, core);
      }
    }
  }

  @override
  bool shouldRepaint(_FireworksPainter old) =>
      old.bursts != bursts || old.colors != colors;
}
