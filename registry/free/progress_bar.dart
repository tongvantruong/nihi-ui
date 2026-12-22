// ---nihi
// title: Progress Bar
// description: A bar that springs to every new value, or runs back and forth while the amount is unknown.
// category: display
// tags: progress, loading, upload, download, linear, percent
// use: Uploads, downloads and goals.
// avoid: The wait is short. Use Loading Dots.
// a11y: Announced as a progress bar with its percentage.
// motion: Catches up smoothly even when the value arrives in jumps.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// A horizontal bar.
///
/// ```dart
/// SpringProgressBar(value: sent / total, semanticLabel: 'Uploading video')
/// ```
class SpringProgressBar extends StatefulWidget {
  /// Creates a bar. Pass a null [value] while the amount is unknown.
  const SpringProgressBar({
    super.key,
    required this.value,
    required this.semanticLabel,
    this.height = 10,
    this.color,
  });

  /// From 0 to 1, or null.
  final double? value;

  /// What is in progress, read by screen readers.
  final String semanticLabel;

  /// Thickness.
  final double height;

  /// Color of the filled part. Defaults to [NiHiTheme.accent].
  final Color? color;

  @override
  State<SpringProgressBar> createState() => _SpringProgressBarState();
}

class _SpringProgressBarState extends State<SpringProgressBar>
    with SingleTickerProviderStateMixin {
  late final AnimationController _run = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1400),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _sync();
  }

  @override
  void didUpdateWidget(SpringProgressBar oldWidget) {
    super.didUpdateWidget(oldWidget);
    _sync();
  }

  void _sync() {
    if (widget.value != null || MediaQuery.disableAnimationsOf(context)) {
      _run.stop();
    } else if (!_run.isAnimating) {
      _run.repeat();
    }
  }

  @override
  void dispose() {
    _run.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final value = widget.value?.clamp(0.0, 1.0);
    return Semantics(
      label: widget.semanticLabel,
      value: value == null ? 'In progress' : '${(value * 100).round()}%',
      child: SpringBuilder(
        from: 0,
        value: value ?? 0,
        builder: (context, shown, _) => AnimatedBuilder(
          animation: _run,
          builder: (context, _) => CustomPaint(
            size: Size(double.infinity, widget.height),
            painter: _BarPainter(
              value == null ? null : shown,
              _run.isAnimating ? _run.value : 0.35,
              widget.color ?? theme.accent,
              theme.fill,
              Directionality.of(context) == TextDirection.rtl,
            ),
          ),
        ),
      ),
    );
  }
}

class _BarPainter extends CustomPainter {
  const _BarPainter(this.value, this.run, this.color, this.track, this.rtl);

  final double? value;
  final double run;
  final Color color;
  final Color track;
  final bool rtl;

  @override
  void paint(Canvas canvas, Size size) {
    if (rtl) {
      canvas.translate(size.width, 0);
      canvas.scale(-1, 1);
    }
    final radius = Radius.circular(size.height / 2);
    final box = RRect.fromRectAndRadius(Offset.zero & size, radius);
    canvas.drawRRect(box, Paint()..color = track);
    canvas.clipRRect(box);
    final t = Curves.easeInOut.transform(run);
    final (from, to) = value == null
        ? (t * 1.5 - 0.5, t * 1.5 - 0.5 + 0.2 + 0.5 * t * (1 - t) * 2)
        : (0.0, value!.clamp(0.0, 1.0));
    if (to <= 0) return;
    canvas.drawRRect(
      RRect.fromLTRBR(
        size.width * from,
        0,
        value == null
            ? size.width * to
            : math.max(size.height, size.width * to),
        size.height,
        radius,
      ),
      Paint()..color = color,
    );
  }

  @override
  bool shouldRepaint(_BarPainter old) => true;
}
