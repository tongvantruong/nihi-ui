// ---nihi
// title: Slide to Confirm
// description: A handle that must be dragged across its track, for actions that should never happen by accident.
// category: buttons
// tags: slide, swipe, confirm, unlock, payment, order, drag
// use: Placing an order, ending a trip or sending money.
// avoid: The action can be undone. Use Spring Button and offer an undo.
// keys: Enter or Space = Confirms
// a11y: Screen readers and keyboards confirm with a normal press, so no dragging is needed.
// motion: The handle follows the finger, springs back when released early and becomes a check mark at the end.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// A track with a handle that confirms when it reaches the other side.
///
/// ```dart
/// SlideToConfirm(
///   label: 'Slide to pay',
///   confirmed: paid,
///   onConfirm: () => setState(() => paid = true),
/// )
/// ```
class SlideToConfirm extends StatefulWidget {
  /// Creates a slide control.
  const SlideToConfirm({
    super.key,
    required this.label,
    required this.confirmed,
    required this.onConfirm,
    this.confirmedLabel = 'Confirmed',
  });

  /// The instruction in the track.
  final String label;

  /// Replaces [label] after confirming.
  final String confirmedLabel;

  /// Whether it is confirmed. Set it back to false to start over.
  final bool confirmed;

  /// Called once the handle reaches the end.
  final VoidCallback onConfirm;

  @override
  State<SlideToConfirm> createState() => _SlideToConfirmState();
}

class _SlideToConfirmState extends State<SlideToConfirm>
    with SingleTickerProviderStateMixin {
  static const double _height = 60;
  late final AnimationController _at = AnimationController.unbounded(
    vsync: this,
    value: widget.confirmed ? 1 : 0,
  );
  double _travel = 1;
  bool _focused = false;

  @override
  void didUpdateWidget(SlideToConfirm oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.confirmed != widget.confirmed) _settle();
  }

  @override
  void dispose() {
    _at.dispose();
    super.dispose();
  }

  void _settle([double velocity = 0]) => _at.springTo(
    widget.confirmed ? 1 : 0,
    NiHiTheme.of(context).bouncy,
    velocity: velocity,
    animate: !MediaQuery.disableAnimationsOf(context),
  );

  void _confirm() {
    if (widget.confirmed) return;
    if (NiHiTheme.of(context).haptics) HapticFeedback.mediumImpact();
    widget.onConfirm();
  }

  double _units(double dx) =>
      (Directionality.of(context) == TextDirection.rtl ? -dx : dx) / _travel;

  void _end(double velocity) {
    if (_at.value > 0.92 || (_at.value > 0.5 && velocity > 3)) _confirm();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _settle(velocity.clamp(-8.0, 8.0));
    });
    WidgetsBinding.instance.scheduleFrame();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final done = widget.confirmed;
    return Semantics(
      button: true,
      enabled: !done,
      liveRegion: done,
      label: done ? widget.confirmedLabel : widget.label,
      onTap: done ? null : _confirm,
      excludeSemantics: true,
      child: FocusableActionDetector(
        enabled: !done,
        onShowFocusHighlight: (focused) => setState(() => _focused = focused),
        actions: {
          ActivateIntent: CallbackAction<ActivateIntent>(
            onInvoke: (_) => _confirm(),
          ),
        },
        child: LayoutBuilder(
          builder: (context, constraints) {
            final width = math.min(constraints.maxWidth, 420.0);
            _travel = math.max(1, width - _height);
            return GestureDetector(
              onHorizontalDragUpdate: done
                  ? null
                  : (d) => _at.value = (_at.value + _units(d.delta.dx)).clamp(
                      0.0,
                      1.0,
                    ),
              onHorizontalDragEnd: done
                  ? null
                  : (d) => _end(_units(d.velocity.pixelsPerSecond.dx)),
              onHorizontalDragCancel: done ? null : () => _end(0),
              child: Container(
                width: width,
                height: _height,
                foregroundDecoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(_height / 2),
                  border: _focused
                      ? Border.all(color: theme.onSurface, width: 2)
                      : null,
                ),
                decoration: BoxDecoration(
                  color: theme.fill,
                  borderRadius: BorderRadius.circular(_height / 2),
                ),
                child: AnimatedBuilder(
                  animation: _at,
                  builder: (context, _) {
                    final t = _at.value.clamp(0.0, 1.0);
                    return Stack(
                      children: [
                        PositionedDirectional(
                          start: 0,
                          top: 0,
                          bottom: 0,
                          width: _height + _travel * t,
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              color: theme.accent.withValues(alpha: t),
                              borderRadius: BorderRadius.circular(_height / 2),
                            ),
                          ),
                        ),
                        Positioned.fill(
                          left: _height,
                          right: _height,
                          child: Center(
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text(
                                done ? widget.confirmedLabel : widget.label,
                                style: TextStyle(
                                  color: done
                                      ? theme.onAccent
                                      : theme.muted.withValues(
                                          alpha: (1 - t * 2).clamp(0.0, 1.0),
                                        ),
                                  fontSize: 16,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ),
                        ),
                        PositionedDirectional(
                          start: _travel * _at.value.clamp(-0.05, 1.03),
                          top: 0,
                          child: Container(
                            width: _height - 10,
                            height: _height - 10,
                            margin: const EdgeInsets.all(5),
                            decoration: BoxDecoration(
                              color: Color.lerp(
                                theme.accent,
                                theme.onAccent,
                                t,
                              ),
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              done
                                  ? Icons.check_rounded
                                  : Icons.arrow_forward_rounded,
                              color: Color.lerp(
                                theme.onAccent,
                                theme.accent,
                                t,
                              ),
                            ),
                          ),
                        ),
                      ],
                    );
                  },
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}
