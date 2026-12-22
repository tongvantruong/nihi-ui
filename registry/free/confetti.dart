// ---nihi
// title: Confetti
// description: A burst of paper that tumbles, slows down in the air and falls out of view.
// category: effects
// tags: confetti, celebrate, party, success, particles, win, goal
// use: A rare moment worth celebrating, such as a finished goal.
// avoid: The moment happens every day.
// a11y: Decoration only. It is hidden from screen readers and skipped with reduced motion.
// motion: 90 pieces with their own speed, spin and drag, drawn in one pass.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// Fires the [Confetti] it is attached to.
class ConfettiController extends ChangeNotifier {
  /// Throws one burst.
  void fire() => notifyListeners();
}

/// Draws confetti over [child].
///
/// ```dart
/// Confetti(
///   controller: confetti,
///   child: const ResultScreen(),
/// )
/// // Later: confetti.fire();
/// ```
class Confetti extends StatefulWidget {
  /// Creates a confetti layer.
  const Confetti({
    super.key,
    required this.controller,
    required this.child,
    this.pieces = 90,
    this.origin = const Alignment(0, 0.4),
    this.colors,
  });

  /// Fires the bursts.
  final ConfettiController controller;

  /// The content underneath.
  final Widget child;

  /// Pieces per burst.
  final int pieces;

  /// Where bursts start.
  final Alignment origin;

  /// Paper colors. Defaults to [NiHiTheme.series].
  final List<Color>? colors;

  @override
  State<Confetti> createState() => _ConfettiState();
}

class _Piece {
  _Piece(math.Random random, int colors)
    : angle = -math.pi / 2 + (random.nextDouble() - 0.5) * 1.9,
      speed = 420 + random.nextDouble() * 620,
      spin = (random.nextDouble() - 0.5) * 16,
      flip = 4 + random.nextDouble() * 9,
      size = 6 + random.nextDouble() * 6,
      color = random.nextInt(colors);

  final double angle;
  final double speed;
  final double spin;
  final double flip;
  final double size;
  final int color;
}

class _ConfettiState extends State<Confetti>
    with SingleTickerProviderStateMixin {
  static const double _seconds = 3.2;
  late final AnimationController _time = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 3200),
  );
  List<_Piece> _pieces = const [];

  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_fire);
  }

  @override
  void didUpdateWidget(Confetti oldWidget) {
    super.didUpdateWidget(oldWidget);
    oldWidget.controller.removeListener(_fire);
    widget.controller.addListener(_fire);
  }

  @override
  void dispose() {
    widget.controller.removeListener(_fire);
    _time.dispose();
    super.dispose();
  }

  void _fire() {
    if (MediaQuery.disableAnimationsOf(context)) return;
    final random = math.Random();
    final colors = (widget.colors ?? NiHiTheme.of(context).series).length;
    _pieces = List.generate(widget.pieces, (_) => _Piece(random, colors));
    _time.forward(from: 0);
  }

  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.passthrough,
    children: [
      widget.child,
      Positioned.fill(
        child: IgnorePointer(
          child: AnimatedBuilder(
            animation: _time,
            builder: (context, _) => !_time.isAnimating
                ? const SizedBox()
                : CustomPaint(
                    painter: _PaperPainter(
                      _pieces,
                      _time.value * _seconds,
                      _time.value,
                      widget.origin,
                      widget.colors ?? NiHiTheme.of(context).series,
                    ),
                  ),
          ),
        ),
      ),
    ],
  );
}

class _PaperPainter extends CustomPainter {
  const _PaperPainter(
    this.pieces,
    this.seconds,
    this.progress,
    this.origin,
    this.colors,
  );

  final List<_Piece> pieces;
  final double seconds;
  final double progress;
  final Alignment origin;
  final List<Color> colors;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.clipRect(Offset.zero & size);
    final start = origin.alongSize(size);
    final fade = ((1 - progress) * 4).clamp(0.0, 1.0);
    // Air slows the throw, while falling speed levels off.
    const drag = 2.4;
    final travelled = (1 - math.exp(-drag * seconds)) / drag;
    for (final piece in pieces) {
      final throwBy = Offset.fromDirection(
        piece.angle,
        piece.speed * travelled,
      );
      final sway = math.sin(seconds * 3 + piece.flip) * 10 * seconds;
      final fall = 170 * seconds + 60 * seconds * seconds - 170 * travelled;
      canvas.save();
      canvas.translate(
        start.dx + throwBy.dx + sway,
        start.dy + throwBy.dy + fall,
      );
      canvas.rotate(piece.spin * seconds);
      canvas.scale(1, math.cos(piece.flip * seconds));
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromCenter(
            center: Offset.zero,
            width: piece.size,
            height: piece.size * 0.62,
          ),
          const Radius.circular(1.5),
        ),
        Paint()..color = colors[piece.color].withValues(alpha: fade),
      );
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(_PaperPainter old) => true;
}
