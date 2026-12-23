// ---nihi
// title: Aurora Background
// description: Large soft lights that drift slowly behind content and take their colors from your theme.
// category: effects
// tags: background, gradient, aurora, mesh, ambient, animated, hero
// use: Behind a welcome screen, a player or a paywall.
// avoid: Behind long text or dense controls.
// a11y: Hidden from screen readers. Check the contrast of text placed on top.
// motion: Drifts in a loop of about half a minute. Reduced motion shows one still picture.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// Paints drifting lights behind [child].
///
/// ```dart
/// AuroraBackground(child: const WelcomeScreen())
/// ```
class AuroraBackground extends StatefulWidget {
  /// Creates a background.
  const AuroraBackground({
    super.key,
    this.child,
    this.colors,
    this.background,
    this.strength = 0.5,
  });

  /// The content on top.
  final Widget? child;

  /// Light colors. Defaults to the first four of [NiHiTheme.series].
  final List<Color>? colors;

  /// Color behind the lights. Defaults to [NiHiTheme.surface].
  final Color? background;

  /// Opacity of each light, from 0 to 1.
  final double strength;

  @override
  State<AuroraBackground> createState() => _AuroraBackgroundState();
}

class _AuroraBackgroundState extends State<AuroraBackground>
    with SingleTickerProviderStateMixin {
  late final AnimationController _drift = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 32),
    value: 0.1,
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _drift.stop();
    } else if (!_drift.isAnimating) {
      _drift.repeat();
    }
  }

  @override
  void dispose() {
    _drift.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Stack(
      fit: StackFit.passthrough,
      children: [
        Positioned.fill(
          child: RepaintBoundary(
            child: CustomPaint(
              painter: _AuroraPainter(
                _drift,
                widget.colors ?? theme.series.take(4).toList(),
                widget.background ?? theme.surface,
                widget.strength,
              ),
            ),
          ),
        ),
        ?widget.child,
      ],
    );
  }
}

class _AuroraPainter extends CustomPainter {
  _AuroraPainter(this.drift, this.colors, this.background, this.strength)
    : super(repaint: drift);

  final Animation<double> drift;
  final List<Color> colors;
  final Color background;
  final double strength;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.clipRect(Offset.zero & size);
    canvas.drawColor(background, BlendMode.src);
    for (final (i, color) in colors.indexed) {
      // Whole turns only, so the loop has no visible seam.
      final a =
          (drift.value * (i.isEven ? 1 : -1) + i / colors.length) * math.pi * 2;
      final center = Offset(
        size.width * (0.5 + 0.42 * math.cos(a)),
        size.height * (0.5 + 0.42 * math.sin(a * 2 + i)),
      );
      final radius = size.longestSide * (0.5 + 0.08 * math.sin(a + i));
      canvas.drawCircle(
        center,
        radius,
        Paint()
          ..shader = RadialGradient(
            colors: [
              color.withValues(alpha: strength),
              color.withValues(alpha: strength * 0.35),
              color.withValues(alpha: 0),
            ],
            stops: const [0, 0.45, 1],
          ).createShader(Rect.fromCircle(center: center, radius: radius)),
      );
    }
  }

  @override
  bool shouldRepaint(_AuroraPainter old) =>
      old.colors != colors || old.background != background;
}
