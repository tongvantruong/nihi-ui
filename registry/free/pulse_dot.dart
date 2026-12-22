// ---nihi
// title: Pulse Dot
// description: A dot that sends out rings, for things that are live right now.
// category: display
// tags: live, pulse, recording, status, realtime, beacon, location
// use: A live stream, a recording or the current position on a map.
// avoid: Several things on the screen would pulse at once.
// a11y: Read as its label, such as "Live".
// motion: Two rings grow and fade every two seconds. Reduced motion shows one still ring.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// A pulsing dot.
///
/// ```dart
/// const PulseDot(semanticLabel: 'Live')
/// ```
class PulseDot extends StatefulWidget {
  /// Creates a dot.
  const PulseDot({
    super.key,
    required this.semanticLabel,
    this.color,
    this.size = 12,
  });

  /// What is live, read by screen readers.
  final String semanticLabel;

  /// Defaults to [NiHiTheme.danger].
  final Color? color;

  /// Diameter of the dot. Its rings reach three times as far.
  final double size;

  @override
  State<PulseDot> createState() => _PulseDotState();
}

class _PulseDotState extends State<PulseDot>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulse = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 2),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _pulse.stop();
    } else if (!_pulse.isAnimating) {
      _pulse.repeat();
    }
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Semantics(
    label: widget.semanticLabel,
    child: CustomPaint(
      size: Size.square(widget.size * 3),
      painter: _PulsePainter(
        _pulse,
        widget.color ?? NiHiTheme.of(context).danger,
        widget.size / 2,
      ),
    ),
  );
}

class _PulsePainter extends CustomPainter {
  _PulsePainter(this.pulse, this.color, this.radius) : super(repaint: pulse);

  final AnimationController pulse;
  final Color color;
  final double radius;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    void ring(double t) => canvas.drawCircle(
      center,
      radius * (1 + 2 * Curves.easeOut.transform(t)),
      Paint()..color = color.withValues(alpha: 0.35 * (1 - t)),
    );
    if (pulse.isAnimating) {
      ring(pulse.value);
      ring((pulse.value + 0.5) % 1);
    } else {
      ring(0.35);
    }
    canvas.drawCircle(center, radius, Paint()..color = color);
  }

  @override
  bool shouldRepaint(_PulsePainter old) =>
      old.color != color || old.radius != radius;
}
