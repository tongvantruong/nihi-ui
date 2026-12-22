// ---nihi
// title: Heart Burst
// description: Double-tap anywhere on a post to like it, and a heart pops up under your finger, tilts and floats away.
// category: effects
// tags: like, double tap, heart, social, video, feed, reaction, tiktok, instagram
// use: Photo and video feeds where liking should not need aiming at a button.
// avoid: Double-tapping already means something on the content, such as zooming a photo.
// a11y: Pair it with a visible like button. Screen readers use that button, since double-tap is theirs.
// motion: Each heart springs up past full size, settles with a tilt, then rises and fades.
// ---

import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// Shows a heart where [child] is double-tapped, and calls [onLike].
///
/// ```dart
/// HeartBurst(
///   onLike: () => setState(() => post.liked = true),
///   child: VideoPost(post),
/// )
/// ```
class HeartBurst extends StatefulWidget {
  /// Creates a double-tap area.
  const HeartBurst({
    super.key,
    required this.child,
    required this.onLike,
    this.size = 96,
    this.colors = const [Color(0xFFFF3B5C), Color(0xFFFF7A45)],
  });

  /// The post.
  final Widget child;

  /// Called on every double tap. Liking twice should keep it liked.
  final VoidCallback onLike;

  /// Size of the heart.
  final double size;

  /// The heart's gradient, from top to bottom.
  final List<Color> colors;

  @override
  State<HeartBurst> createState() => _HeartBurstState();
}

class _Heart {
  _Heart(this.at, this.tilt, this.controller);

  final Offset at;
  final double tilt;
  final AnimationController controller;
}

class _HeartBurstState extends State<HeartBurst> with TickerProviderStateMixin {
  final List<_Heart> _hearts = [];
  final math.Random _random = math.Random();
  Offset _last = Offset.zero;

  void _burst() {
    widget.onLike();
    final theme = NiHiTheme.of(context);
    if (theme.haptics) unawaited(HapticFeedback.lightImpact());
    if (MediaQuery.disableAnimationsOf(context)) return;
    final controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    );
    final heart = _Heart(_last, (_random.nextDouble() - 0.5) * 0.6, controller);
    setState(() => _hearts.add(heart));
    controller.forward().whenCompleteOrCancel(() {
      if (!mounted) return;
      setState(() => _hearts.remove(heart));
      controller.dispose();
    });
  }

  @override
  void dispose() {
    for (final heart in _hearts) {
      heart.controller.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => GestureDetector(
    behavior: HitTestBehavior.opaque,
    excludeFromSemantics: true,
    onDoubleTapDown: (d) => _last = d.localPosition,
    onDoubleTap: _burst,
    child: Stack(
      clipBehavior: Clip.none,
      fit: StackFit.passthrough,
      children: [
        widget.child,
        for (final heart in _hearts)
          AnimatedBuilder(
            key: ObjectKey(heart),
            animation: heart.controller,
            builder: (context, _) {
              final t = heart.controller.value;
              // Pop past full size, settle, then drift up and fade.
              final pop = t < 0.25
                  ? Curves.easeOutBack.transform(t / 0.25) * 1.15
                  : t < 0.4
                  ? 1.15 - 0.15 * ((t - 0.25) / 0.15)
                  : 1.0;
              final leave = ((t - 0.55) / 0.45).clamp(0.0, 1.0);
              final s = widget.size;
              return Positioned(
                left: heart.at.dx - s / 2,
                top: heart.at.dy - s / 2 - leave * s * 0.9,
                width: s,
                height: s,
                child: IgnorePointer(
                  child: Opacity(
                    opacity: 1 - leave,
                    child: Transform.rotate(
                      angle: heart.tilt,
                      child: Transform.scale(
                        scale: pop * (1 + leave * 0.3),
                        child: ShaderMask(
                          blendMode: BlendMode.srcIn,
                          shaderCallback: (rect) => LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            colors: widget.colors,
                          ).createShader(rect),
                          child: Icon(
                            Icons.favorite,
                            size: s,
                            shadows: const [
                              Shadow(color: Color(0x55000000), blurRadius: 16),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              );
            },
          ),
      ],
    ),
  );
}
