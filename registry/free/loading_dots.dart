// ---nihi
// title: Loading Dots
// description: Three dots that hop in a wave, for short waits inside buttons, bubbles and lists.
// category: display
// tags: loading, spinner, dots, typing, wait, indicator
// use: A wait of one to three seconds in a small space.
// avoid: You know how much is left. Use Progress Bar.
// a11y: Read as "Loading".
// motion: Each dot hops a little after the one before it. Reduced motion shows still dots.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// Three hopping dots.
///
/// ```dart
/// const LoadingDots()
/// ```
class LoadingDots extends StatefulWidget {
  /// Creates the dots.
  const LoadingDots({
    super.key,
    this.color,
    this.size = 9,
    this.semanticLabel = 'Loading',
  });

  /// Dot color. Defaults to [NiHiTheme.accent].
  final Color? color;

  /// Diameter of each dot.
  final double size;

  /// Read by screen readers.
  final String semanticLabel;

  @override
  State<LoadingDots> createState() => _LoadingDotsState();
}

class _LoadingDotsState extends State<LoadingDots>
    with SingleTickerProviderStateMixin {
  late final AnimationController _wave = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1100),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _wave.stop();
    } else if (!_wave.isAnimating) {
      _wave.repeat();
    }
  }

  @override
  void dispose() {
    _wave.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Semantics(
    label: widget.semanticLabel,
    child: CustomPaint(
      size: Size(widget.size * 4.4, widget.size * 1.8),
      painter: _DotsPainter(
        _wave,
        widget.color ?? NiHiTheme.of(context).accent,
        widget.size,
      ),
    ),
  );
}

class _DotsPainter extends CustomPainter {
  _DotsPainter(this.wave, this.color, this.size) : super(repaint: wave);

  final AnimationController wave;
  final Color color;
  final double size;

  @override
  void paint(Canvas canvas, Size area) {
    for (var i = 0; i < 3; i++) {
      final phase = (wave.value - i * 0.14) % 1;
      final hop = wave.isAnimating && phase < 0.5
          ? math.sin(phase * 2 * math.pi)
          : 0.0;
      canvas.drawCircle(
        Offset(
          size * (0.5 + i * 1.7),
          area.height - size / 2 - hop * size * 0.8,
        ),
        size / 2,
        Paint()..color = color.withValues(alpha: 0.5 + 0.5 * hop),
      );
    }
  }

  @override
  bool shouldRepaint(_DotsPainter old) =>
      old.color != color || old.size != size;
}
