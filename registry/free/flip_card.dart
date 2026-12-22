// ---nihi
// title: Flip Card
// description: A card with two sides that turns over with real depth and follows a sideways drag.
// category: cards
// tags: flip, card, flashcard, 3d, two sides, learn, reveal
// use: Flashcards, or a card with details on its back.
// avoid: People need both sides at the same time.
// keys: Enter or Space = Turns the card
// a11y: Only the visible side is read, and turning it is announced as an action.
// motion: Turns with a bouncy spring that keeps the speed of a flick.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// A card that can be turned.
///
/// ```dart
/// FlipCard(front: const WordSide('casa'), back: const WordSide('house'))
/// ```
class FlipCard extends StatefulWidget {
  /// Creates a card. Both sides should have the same size.
  const FlipCard({
    super.key,
    required this.front,
    required this.back,
    this.semanticLabel = 'Turn card',
  });

  /// Visible at first.
  final Widget front;

  /// Visible after turning.
  final Widget back;

  /// What a tap does, read by screen readers.
  final String semanticLabel;

  @override
  State<FlipCard> createState() => _FlipCardState();
}

class _FlipCardState extends State<FlipCard>
    with SingleTickerProviderStateMixin {
  /// Half turns. Even numbers show the front.
  late final AnimationController _turn = AnimationController.unbounded(
    vsync: this,
  );
  int _target = 0;
  bool _focused = false;

  @override
  void dispose() {
    _turn.dispose();
    super.dispose();
  }

  void _go(int target, [double velocity = 0]) {
    setState(() => _target = target);
    _turn.springTo(
      target.toDouble(),
      const SpringDescription(mass: 1, stiffness: 160, damping: 17),
      velocity: velocity,
      animate: !MediaQuery.disableAnimationsOf(context),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    void flip() => _go(_target + 1);
    return Semantics(
      container: true,
      button: true,
      onTap: flip,
      hint: widget.semanticLabel,
      child: FocusableActionDetector(
        mouseCursor: SystemMouseCursors.click,
        onShowFocusHighlight: (focused) => setState(() => _focused = focused),
        actions: {
          ActivateIntent: CallbackAction<ActivateIntent>(
            onInvoke: (_) {
              flip();
              return null;
            },
          ),
        },
        child: LayoutBuilder(
          builder: (context, constraints) {
            final width = constraints.maxWidth.isFinite
                ? constraints.maxWidth
                : 300.0;
            return GestureDetector(
              excludeFromSemantics: true,
              onTap: flip,
              onHorizontalDragUpdate: (d) =>
                  _turn.value += d.delta.dx / width * 1.3,
              onHorizontalDragEnd: (d) {
                final v = d.velocity.pixelsPerSecond.dx / width;
                _go((_turn.value + v * 0.25).round(), v);
              },
              onHorizontalDragCancel: () => _go(_turn.value.round()),
              child: AnimatedBuilder(
                animation: _turn,
                builder: (context, _) {
                  final half = _turn.value % 2;
                  final back = half > 0.5 && half < 1.5;
                  final angle = (half - (back ? 1 : 0)) * math.pi;
                  return Transform(
                    alignment: Alignment.center,
                    transform: Matrix4.identity()
                      ..setEntry(3, 2, 0.0012)
                      ..rotateY(angle),
                    child: Container(
                      foregroundDecoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(theme.radiusLarge),
                        border: _focused
                            ? Border.all(color: theme.onSurface, width: 2)
                            : null,
                      ),
                      child: back ? widget.back : widget.front,
                    ),
                  );
                },
              ),
            );
          },
        ),
      ),
    );
  }
}
