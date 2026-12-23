// ---nihi
// title: Glow Border
// description: A rainbow border that flows around its child while an AI is thinking, and calms to a thin line when it is done.
// category: effects
// tags: ai, glow, border, gradient, thinking, loading, prompt, gemini, siri, chat
// use: A prompt field, answer card or screen edge while an AI works.
// avoid: Nothing is happening. A moving border that never stops tires the eye.
// a11y: Decoration only. Announce the work in text, such as "Thinking". It holds still with reduced motion.
// motion: Colors circle the edge, with a soft glow that breathes in and out.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// Draws a flowing gradient border around [child] while [active].
///
/// ```dart
/// GlowBorder(
///   active: thinking,
///   child: PromptField(controller: prompt),
/// )
/// ```
class GlowBorder extends StatefulWidget {
  /// Creates a glowing border.
  const GlowBorder({
    super.key,
    required this.child,
    this.active = true,
    this.radius = 24,
    this.width = 2,
    this.colors = const [
      Color(0xFF4F8BFF),
      Color(0xFFB36BFF),
      Color(0xFFFF6B9A),
      Color(0xFFFFB36B),
      Color(0xFF4FD6C9),
      Color(0xFF4F8BFF),
    ],
  });

  /// The content inside the border.
  final Widget child;

  /// Whether it flows and glows. Off, it is a thin line.
  final bool active;

  /// Corner radius.
  final double radius;

  /// Width of the border.
  final double width;

  /// Colors around the edge. The last should match the first.
  final List<Color> colors;

  @override
  State<GlowBorder> createState() => _GlowBorderState();
}

class _GlowBorderState extends State<GlowBorder>
    with SingleTickerProviderStateMixin {
  late final AnimationController _spin;

  @override
  void initState() {
    super.initState();
    _spin = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 3),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _sync();
  }

  @override
  void didUpdateWidget(GlowBorder oldWidget) {
    super.didUpdateWidget(oldWidget);
    _sync();
  }

  void _sync() {
    final run = widget.active && !MediaQuery.disableAnimationsOf(context);
    if (run && !_spin.isAnimating) {
      _spin.repeat();
    } else if (!run && _spin.isAnimating) {
      _spin.stop();
    }
  }

  @override
  void dispose() {
    _spin.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return TweenAnimationBuilder<double>(
      tween: Tween(end: widget.active ? 1 : 0),
      duration: const Duration(milliseconds: 500),
      curve: Curves.easeOutCubic,
      builder: (context, on, child) => AnimatedBuilder(
        animation: _spin,
        builder: (context, child) => CustomPaint(
          foregroundPainter: _GlowPainter(
            turn: _spin.value,
            on: on,
            radius: widget.radius,
            width: widget.width,
            colors: widget.colors,
            rest: theme.line,
          ),
          child: child,
        ),
        child: child,
      ),
      child: Padding(
        padding: EdgeInsets.all(widget.width),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(
            math.max(0, widget.radius - widget.width),
          ),
          child: widget.child,
        ),
      ),
    );
  }
}

class _GlowPainter extends CustomPainter {
  const _GlowPainter({
    required this.turn,
    required this.on,
    required this.radius,
    required this.width,
    required this.colors,
    required this.rest,
  });

  final double turn;
  final double on;
  final double radius;
  final double width;
  final List<Color> colors;
  final Color rest;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty || colors.length < 2) return;
    final rect = Offset.zero & size;
    final shape = RRect.fromRectAndRadius(
      rect.deflate(width / 2),
      Radius.circular(radius),
    );
    if (on < 1) {
      canvas.drawRRect(
        shape,
        Paint()
          ..color = rest.withValues(alpha: rest.a * (1 - on))
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1,
      );
    }
    if (on == 0) return;
    final shader = SweepGradient(
      colors: colors,
      transform: GradientRotation(turn * math.pi * 2),
    ).createShader(rect);
    final breathe = 0.7 + 0.3 * math.sin(turn * math.pi * 4);
    // The glow, outside and soft.
    canvas.drawRRect(
      shape,
      Paint()
        ..shader = shader
        ..style = PaintingStyle.stroke
        ..strokeWidth = width * 4
        ..color = const Color(0xFFFFFFFF).withValues(alpha: on * 0.5 * breathe)
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, 10 * on),
    );
    canvas.drawRRect(
      shape,
      Paint()
        ..shader = shader
        ..style = PaintingStyle.stroke
        ..strokeWidth = width
        ..color = const Color(0xFFFFFFFF).withValues(alpha: on),
    );
  }

  @override
  bool shouldRepaint(_GlowPainter old) =>
      old.turn != turn ||
      old.on != on ||
      old.radius != radius ||
      old.width != width ||
      old.colors != colors ||
      old.rest != rest;
}
