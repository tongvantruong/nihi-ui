// ---nihi
// title: Skeleton
// description: Placeholder shapes with one shared band of light that sweeps across all of them together.
// category: display
// tags: skeleton, shimmer, loading, placeholder, content loader
// use: Content whose layout is known takes longer than a moment to load.
// avoid: Loading takes less than about 300 milliseconds. Show nothing instead.
// a11y: The whole group is read once as "Loading".
// motion: The light moves across the group in 1.6 seconds. Reduced motion shows still shapes.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// Sweeps light over the [SkeletonBox]es inside [child].
///
/// ```dart
/// Skeleton(
///   child: Row(
///     children: [
///       SkeletonBox.circle(48),
///       const SizedBox(width: 12),
///       const Expanded(child: SkeletonBox(height: 16)),
///     ],
///   ),
/// )
/// ```
class Skeleton extends StatefulWidget {
  /// Creates a group of placeholders.
  const Skeleton({
    super.key,
    required this.child,
    this.semanticLabel = 'Loading',
  });

  /// A layout made of [SkeletonBox]es.
  final Widget child;

  /// Read by screen readers.
  final String semanticLabel;

  @override
  State<Skeleton> createState() => _SkeletonState();
}

class _SkeletonState extends State<Skeleton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _sweep = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1600),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _sweep.stop();
    } else if (!_sweep.isAnimating) {
      _sweep.repeat();
    }
  }

  @override
  void dispose() {
    _sweep.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final base = theme.onSurface.withValues(alpha: 0.09);
    final light = theme.onSurface.withValues(alpha: 0.19);
    return Semantics(
      label: widget.semanticLabel,
      excludeSemantics: true,
      child: AnimatedBuilder(
        animation: _sweep,
        builder: (context, child) => ShaderMask(
          blendMode: BlendMode.srcIn,
          shaderCallback: (bounds) {
            final x = _sweep.value * 4 - 2;
            return LinearGradient(
              begin: Alignment(x - 0.8, -0.3),
              end: Alignment(x + 0.8, 0.3),
              colors: [base, _sweep.isAnimating ? light : base, base],
            ).createShader(bounds);
          },
          child: child,
        ),
        child: widget.child,
      ),
    );
  }
}

/// One placeholder shape inside a [Skeleton].
class SkeletonBox extends StatelessWidget {
  /// Creates a rounded box. It fills the width when [width] is left out.
  const SkeletonBox({super.key, this.width, this.height = 14, this.radius = 7});

  /// Creates a circle as wide as [diameter], for an avatar.
  const SkeletonBox.circle(double diameter, {super.key})
    : width = diameter,
      height = diameter,
      radius = diameter / 2;

  /// Width of the box.
  final double? width;

  /// Height of the box.
  final double height;

  /// Corner radius.
  final double radius;

  @override
  Widget build(BuildContext context) => Container(
    width: width,
    height: height,
    decoration: BoxDecoration(
      color: const Color(0xFF000000),
      borderRadius: BorderRadius.circular(radius),
    ),
  );
}
