// ---nihi
// title: Shimmer Text
// description: Text with a soft light passing through it, for work that is still going on.
// category: effects
// tags: shimmer, loading text, ai, thinking, shine, status
// use: A status line such as "Looking for flights" while something runs.
// avoid: Nothing is happening. It reads as loading.
// a11y: Read as normal text and announced when it changes.
// motion: The light crosses every two seconds. Reduced motion shows plain text.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// Text with a moving highlight.
///
/// ```dart
/// const ShimmerText('Looking for flights')
/// ```
class ShimmerText extends StatefulWidget {
  /// Creates a shimmering text.
  const ShimmerText(this.text, {super.key, this.style});

  /// The status.
  final String text;

  /// Text style. Its color is replaced.
  final TextStyle? style;

  @override
  State<ShimmerText> createState() => _ShimmerTextState();
}

class _ShimmerTextState extends State<ShimmerText>
    with SingleTickerProviderStateMixin {
  late final AnimationController _run = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 2),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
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
    return AnimatedBuilder(
      animation: _run,
      builder: (context, child) => ShaderMask(
        blendMode: BlendMode.srcIn,
        shaderCallback: (bounds) {
          final x = _run.value * 4 - 2;
          return LinearGradient(
            begin: Alignment(x - 0.7, 0),
            end: Alignment(x + 0.7, 0),
            colors: [theme.muted, theme.onSurface, theme.muted],
          ).createShader(bounds);
        },
        child: child,
      ),
      child: Semantics(
        liveRegion: true,
        child: Text(
          widget.text,
          // Any opaque color works, because the shader paints over it.
          style: const TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w500,
          ).merge(widget.style).copyWith(color: theme.onSurface),
        ),
      ),
    );
  }
}
