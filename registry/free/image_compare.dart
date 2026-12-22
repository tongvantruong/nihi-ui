// ---nihi
// title: Image Compare
// description: Two pictures on top of each other with a handle that wipes between before and after.
// category: media
// tags: before after, compare, slider, image, photo editor, wipe
// use: Showing the effect of a filter, repair or renovation.
// avoid: The pictures don't show the same thing from the same place.
// keys: Arrow Left or Right = Moves the handle
// a11y: One adjustable control that reads how much of the second picture is visible.
// motion: The handle springs to a tap and swings gently once to show that it moves.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// Wipes between two widgets of the same size.
///
/// ```dart
/// AspectRatio(
///   aspectRatio: 3 / 2,
///   child: ImageCompare(
///     before: Image.asset('before.jpg', fit: BoxFit.cover),
///     after: Image.asset('after.jpg', fit: BoxFit.cover),
///   ),
/// )
/// ```
class ImageCompare extends StatefulWidget {
  /// Creates a comparison. It fills the space it is given.
  const ImageCompare({
    super.key,
    required this.before,
    required this.after,
    this.semanticLabel = 'Compare before and after',
  });

  /// Visible left of the handle.
  final Widget before;

  /// Visible right of the handle.
  final Widget after;

  /// Read by screen readers.
  final String semanticLabel;

  @override
  State<ImageCompare> createState() => _ImageCompareState();
}

class _ImageCompareState extends State<ImageCompare>
    with SingleTickerProviderStateMixin {
  late final AnimationController _at = AnimationController.unbounded(
    vsync: this,
    value: 0.5,
  );
  bool _hinted = false;
  bool _focused = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_hinted || MediaQuery.disableAnimationsOf(context)) return;
    _hinted = true;
    _at.springTo(
      0.5,
      const SpringDescription(mass: 1, stiffness: 40, damping: 5),
      velocity: 0.9,
    );
  }

  @override
  void dispose() {
    _at.dispose();
    super.dispose();
  }

  void _go(double target) => _at.springTo(
    target.clamp(0.0, 1.0),
    NiHiTheme.of(context).smooth,
    animate: !MediaQuery.disableAnimationsOf(context),
  );

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        return Focus(
          onFocusChange: (focused) => setState(() => _focused = focused),
          onKeyEvent: (_, event) {
            if (event is KeyUpEvent) return KeyEventResult.ignored;
            final by = switch (event.logicalKey) {
              LogicalKeyboardKey.arrowRight => 0.1,
              LogicalKeyboardKey.arrowLeft => -0.1,
              _ => 0.0,
            };
            if (by == 0) return KeyEventResult.ignored;
            _go(_at.value + by);
            return KeyEventResult.handled;
          },
          child: GestureDetector(
            excludeFromSemantics: true,
            onHorizontalDragUpdate: (d) =>
                _at.value = (_at.value + d.delta.dx / width).clamp(0.0, 1.0),
            onTapUp: (d) => _go(d.localPosition.dx / width),
            child: AnimatedBuilder(
              animation: _at,
              builder: (context, _) {
                final t = _at.value.clamp(0.0, 1.0);
                String text(double t) =>
                    '${((1 - t.clamp(0.0, 1.0)) * 100).round()}% after';
                return Semantics(
                  slider: true,
                  label: widget.semanticLabel,
                  value: text(t),
                  increasedValue: text(t - 0.1),
                  decreasedValue: text(t + 0.1),
                  onIncrease: () => _go(t - 0.1),
                  onDecrease: () => _go(t + 0.1),
                  excludeSemantics: true,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(theme.radiusMedium),
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        widget.after,
                        ClipRect(clipper: _Left(t), child: widget.before),
                        Positioned(
                          left: width * t - 22,
                          top: 0,
                          bottom: 0,
                          width: 44,
                          child: Stack(
                            alignment: Alignment.center,
                            children: [
                              Container(
                                width: 3,
                                color: const Color(0xFFFFFFFF),
                              ),
                              Container(
                                width: 40,
                                height: 40,
                                decoration: BoxDecoration(
                                  color: const Color(0xFFFFFFFF),
                                  shape: BoxShape.circle,
                                  border: _focused
                                      ? Border.all(
                                          color: const Color(0xFF14171A),
                                          width: 3,
                                        )
                                      : null,
                                  boxShadow: [
                                    BoxShadow(
                                      color: theme.shadow,
                                      blurRadius: 10,
                                    ),
                                  ],
                                ),
                                child: const Icon(
                                  Icons.unfold_more_rounded,
                                  textDirection: TextDirection.ltr,
                                  color: Color(0xFF14171A),
                                  applyTextScaling: false,
                                ).rotated,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        );
      },
    );
  }
}

extension on Widget {
  Widget get rotated => RotatedBox(quarterTurns: 1, child: this);
}

class _Left extends CustomClipper<Rect> {
  const _Left(this.t);
  final double t;
  @override
  Rect getClip(Size size) => Rect.fromLTWH(0, 0, size.width * t, size.height);
  @override
  bool shouldReclip(_Left old) => old.t != t;
}
