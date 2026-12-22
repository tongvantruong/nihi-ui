// ---nihi
// title: Snowfall
// description: Snow that drifts down over any screen, with near flakes larger and faster than far ones.
// category: effects
// tags: snow, christmas, noel, winter, holiday, seasonal, particles, background
// use: A holiday theme, a winter sale or a greeting screen.
// avoid: The screen is for reading or work. Moving flakes pull the eye.
// a11y: Decoration only. It is hidden from screen readers and stands still with reduced motion.
// motion: Each flake falls at its own speed and sways in the wind, in three layers of depth.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';

/// Lets snow fall over [child].
///
/// ```dart
/// Snowfall(
///   child: const GreetingScreen(),
/// )
/// ```
class Snowfall extends StatefulWidget {
  /// Creates a snow layer.
  const Snowfall({
    super.key,
    required this.child,
    this.flakes = 90,
    this.wind = 0.3,
    this.color = const Color(0xFFFFFFFF),
    this.falling = true,
  });

  /// The content underneath.
  final Widget child;

  /// Number of flakes on screen.
  final int flakes;

  /// Sideways drift, from -1 (to the left) to 1 (to the right).
  final double wind;

  /// Color of the flakes. White shows on dark and photo backgrounds.
  final Color color;

  /// Whether snow is falling. Turning it off lets the flakes on screen fall
  /// out of view.
  final bool falling;

  @override
  State<Snowfall> createState() => _SnowfallState();
}

class _Flake {
  _Flake(math.Random random)
    : x = random.nextDouble(),
      y = random.nextDouble(),
      depth = random.nextDouble(),
      sway = random.nextDouble() * math.pi * 2;

  /// Start position, as a share of the width and height.
  final double x;
  final double y;

  /// 0 is far away, 1 is close.
  final double depth;
  final double sway;
}

class _SnowfallState extends State<Snowfall>
    with SingleTickerProviderStateMixin {
  late final Ticker _ticker;
  final ValueNotifier<double> _seconds = ValueNotifier(0);
  List<_Flake> _flakes = const [];
  double? _stoppedAt;

  @override
  void initState() {
    super.initState();
    _ticker = createTicker(_tick);
    _flakes = _make(widget.flakes);
    // Starting without snow shows none, and needs no ticker.
    if (!widget.falling) _stoppedAt = double.negativeInfinity;
  }

  List<_Flake> _make(int count) {
    final random = math.Random(7);
    return List.generate(count, (_) => _Flake(random));
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _sync();
  }

  @override
  void didUpdateWidget(Snowfall oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.flakes != widget.flakes) _flakes = _make(widget.flakes);
    if (oldWidget.falling != widget.falling) {
      _stoppedAt = widget.falling ? null : _seconds.value;
    }
    _sync();
  }

  void _sync() {
    final still = MediaQuery.disableAnimationsOf(context);
    if (still && _ticker.isActive) {
      _offset = _seconds.value;
      _ticker.stop();
    }
    final resting = _stoppedAt == double.negativeInfinity;
    if (!still && !resting && !_ticker.isActive) _ticker.start();
  }

  double _offset = 0;

  void _tick(Duration elapsed) {
    final now = _offset + elapsed.inMicroseconds / 1e6;
    // Let the last flakes leave, then rest.
    if (_stoppedAt case final stopped? when now - stopped > 12) {
      _offset = now;
      _ticker.stop();
      return;
    }
    _seconds.value = now;
  }

  @override
  void dispose() {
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
                painter: _SnowPainter(
                  _flakes,
                  _seconds,
                  widget.wind,
                  widget.color,
                  _stoppedAt,
                ),
              ),
            ),
          ),
        ),
      ),
    ],
  );
}

class _SnowPainter extends CustomPainter {
  _SnowPainter(this.flakes, this.seconds, this.wind, this.color, this.stoppedAt)
    : super(repaint: seconds);

  final List<_Flake> flakes;
  final ValueNotifier<double> seconds;
  final double wind;
  final Color color;
  final double? stoppedAt;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty || stoppedAt == double.negativeInfinity) return;
    canvas.clipRect(Offset.zero & size);
    final t = seconds.value;
    final paint = Paint();
    final soft = Paint()
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 1.5);
    final span = size.height + 20;
    for (final flake in flakes) {
      final speed = 18 + 46 * flake.depth;
      final travel = flake.y * span + speed * t;
      // Once stopped, a flake that wrapped around after that stays gone.
      if (stoppedAt case final stopped?) {
        final lap = (flake.y * span + speed * stopped) ~/ span;
        if (travel ~/ span > lap) continue;
      }
      final y = travel % span - 10;
      final drift = wind * 30 * (0.5 + flake.depth) * t;
      final x =
          (flake.x * size.width +
                  drift +
                  math.sin(t * (0.6 + flake.depth) + flake.sway) * 12) %
              (size.width + 10) -
          5;
      final radius = 0.8 + 2.6 * flake.depth;
      final alpha = 0.35 + 0.55 * flake.depth;
      final brush = flake.depth > 0.75 ? soft : paint;
      brush.color = color.withValues(alpha: color.a * alpha);
      canvas.drawCircle(Offset(x, y), radius, brush);
    }
  }

  @override
  bool shouldRepaint(_SnowPainter old) =>
      old.flakes != flakes ||
      old.wind != wind ||
      old.color != color ||
      old.stoppedAt != stoppedAt;
}
