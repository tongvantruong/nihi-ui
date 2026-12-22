// ---nihi
// title: Like Button
// description: A heart that fills with a bounce and a burst of dots, next to a count that rolls.
// category: buttons
// tags: like, heart, favorite, reaction, social, burst, count
// use: A light reaction on a post, photo or product.
// avoid: Liking has consequences, such as sending a message to someone.
// keys: Enter or Space = Likes or unlikes
// motion: The heart overshoots while eight dots fly out. Reduced motion only changes the fill.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// A heart toggle with an optional count.
///
/// ```dart
/// LikeButton(
///   liked: post.liked,
///   count: post.likes,
///   onChanged: (liked) => toggleLike(post, liked),
/// )
/// ```
class LikeButton extends StatelessWidget {
  /// Creates a like button. Pass a null [onChanged] to disable it.
  const LikeButton({
    super.key,
    required this.liked,
    required this.onChanged,
    this.count,
    this.semanticLabel = 'Like',
    this.color,
    this.size = 28,
  });

  /// Whether the heart is filled.
  final bool liked;

  /// Called with the requested value.
  final ValueChanged<bool>? onChanged;

  /// Shown next to the heart. It should already include this like.
  final int? count;

  /// What the heart means, read by screen readers.
  final String semanticLabel;

  /// Color of the filled heart. Defaults to [NiHiTheme.danger].
  final Color? color;

  /// Heart size.
  final double size;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final color = this.color ?? theme.danger;
    return Pressable(
      onTap: onChanged == null ? null : () => onChanged!(!liked),
      semanticLabel: semanticLabel,
      semanticValue: count?.toString(),
      toggled: liked,
      radius: 24,
      scale: 0.85,
      haptics: true,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            // Without a count the heart is narrower than the 48 px target.
            mainAxisAlignment: MainAxisAlignment.center,
            spacing: 8,
            children: [
              SpringBuilder(
                value: liked ? 1 : 0,
                spring: theme.bouncy,
                builder: (context, t, _) => CustomPaint(
                  painter: liked && t < 1 ? _BurstPainter(t, color) : null,
                  child: Stack(
                    children: [
                      Icon(
                        Icons.favorite_border_rounded,
                        size: size,
                        color: theme.onSurface.withValues(
                          alpha: 1 - t.clamp(0.0, 1.0),
                        ),
                      ),
                      Transform.scale(
                        scale: math.max(0, t),
                        child: Icon(
                          Icons.favorite_rounded,
                          size: size,
                          color: color,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              if (count != null)
                AnimatedSwitcher(
                  duration: MediaQuery.disableAnimationsOf(context)
                      ? Duration.zero
                      : const Duration(milliseconds: 220),
                  transitionBuilder: (child, animation) => FadeTransition(
                    opacity: animation,
                    child: SlideTransition(
                      position: animation.drive(
                        Tween(begin: const Offset(0, 0.6), end: Offset.zero),
                      ),
                      child: child,
                    ),
                  ),
                  child: Text(
                    '$count',
                    key: ValueKey(count),
                    style: TextStyle(
                      color: theme.onSurface,
                      fontSize: 16,
                      fontWeight: FontWeight.w500,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _BurstPainter extends CustomPainter {
  const _BurstPainter(this.t, this.color);

  final double t;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final progress = t.clamp(0.0, 1.0);
    final paint = Paint()..color = color.withValues(alpha: 1 - progress);
    for (var i = 0; i < 8; i++) {
      canvas.drawCircle(
        size.center(Offset.zero) +
            Offset.fromDirection(
              i * math.pi / 4 + 0.4,
              size.width * (0.35 + 0.65 * progress),
            ),
        i.isEven ? 3 : 2,
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(_BurstPainter old) => old.t != t || old.color != color;
}
