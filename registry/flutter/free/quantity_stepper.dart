// ---nihi
// title: Quantity Stepper
// description: Minus and plus around a number that rolls up or down, repeating faster while a button is held.
// category: selection
// tags: stepper, quantity, counter, number, plus, minus, cart, guests
// use: Small whole numbers, such as items in a cart or guests at a table.
// avoid: The range is large. Use Elastic Slider or Number Pad.
// keys: Arrow Up or Right = Adds one | Arrow Down or Left = Takes one away | Tab = Moves between minus and plus | Enter or Space = Steps once
// a11y: The current amount is announced after each step.
// motion: The number rolls in the direction it changes.
// ---

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';

/// A number with a minus and a plus button.
///
/// ```dart
/// QuantityStepper(
///   value: guests,
///   min: 1,
///   max: 8,
///   semanticLabel: 'Guests',
///   onChanged: (value) => setState(() => guests = value),
/// )
/// ```
class QuantityStepper extends StatefulWidget {
  /// Creates a stepper.
  const QuantityStepper({
    super.key,
    required this.value,
    required this.onChanged,
    required this.semanticLabel,
    this.min = 0,
    this.max = 99,
  });

  /// The current amount.
  final int value;

  /// Called with the requested amount.
  final ValueChanged<int> onChanged;

  /// What is counted, read by screen readers.
  final String semanticLabel;

  /// Smallest amount.
  final int min;

  /// Largest amount.
  final int max;

  @override
  State<QuantityStepper> createState() => _QuantityStepperState();
}

class _QuantityStepperState extends State<QuantityStepper> {
  int _direction = 1;
  Timer? _repeat;

  @override
  void dispose() {
    _repeat?.cancel();
    super.dispose();
  }

  void _step(int by) {
    final next = widget.value + by;
    if (next < widget.min || next > widget.max) return _stop();
    setState(() => _direction = by);
    widget.onChanged(next);
  }

  void _hold(int by, [int delay = 420]) {
    _repeat = Timer(Duration(milliseconds: delay), () {
      _step(by);
      if (_repeat != null) _hold(by, (delay * 0.75).clamp(50, 420).round());
    });
  }

  void _stop() {
    _repeat?.cancel();
    _repeat = null;
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    Widget button(IconData icon, int by, String verb) {
      final next = widget.value + by;
      final enabled = next >= widget.min && next <= widget.max;
      return Listener(
        onPointerDown: enabled ? (_) => _hold(by) : null,
        onPointerUp: (_) => _stop(),
        onPointerCancel: (_) => _stop(),
        child: Pressable(
          onTap: enabled ? () => _step(by) : null,
          semanticLabel: '$verb ${widget.semanticLabel}',
          radius: 24,
          scale: 0.86,
          haptics: true,
          child: AnimatedOpacity(
            opacity: enabled ? 1 : 0.35,
            duration: const Duration(milliseconds: 160),
            child: Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: theme.surface,
                shape: BoxShape.circle,
                border: Border.all(color: theme.line),
              ),
              child: Icon(icon, size: 22, color: theme.onSurface),
            ),
          ),
        ),
      );
    }

    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.arrowUp): () => _step(1),
        const SingleActivator(LogicalKeyboardKey.arrowRight): () => _step(1),
        const SingleActivator(LogicalKeyboardKey.arrowDown): () => _step(-1),
        const SingleActivator(LogicalKeyboardKey.arrowLeft): () => _step(-1),
      },
      child: Container(
        padding: const EdgeInsets.all(5),
        decoration: BoxDecoration(
          color: theme.fill,
          borderRadius: BorderRadius.circular(32),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            button(Icons.remove_rounded, -1, 'Fewer'),
            Semantics(
              liveRegion: true,
              label: '${widget.semanticLabel}: ${widget.value}',
              excludeSemantics: true,
              child: ConstrainedBox(
                constraints: const BoxConstraints(minWidth: 52),
                child: ClipRect(
                  child: AnimatedSwitcher(
                    duration: MediaQuery.disableAnimationsOf(context)
                        ? Duration.zero
                        : const Duration(milliseconds: 240),
                    switchInCurve: Curves.easeOutCubic,
                    switchOutCurve: Curves.easeIn,
                    transitionBuilder: (child, animation) {
                      final entering = child.key == ValueKey(widget.value);
                      final from = (entering ? 0.9 : -0.9) * _direction;
                      return FadeTransition(
                        opacity: CurvedAnimation(
                          parent: animation,
                          curve: const Interval(0.2, 1),
                        ),
                        child: SlideTransition(
                          position: animation.drive(
                            Tween(begin: Offset(0, from), end: Offset.zero),
                          ),
                          child: child,
                        ),
                      );
                    },
                    child: Text(
                      '${widget.value}',
                      key: ValueKey(widget.value),
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: theme.onSurface,
                        fontSize: 19,
                        fontWeight: FontWeight.w600,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
                  ),
                ),
              ),
            ),
            button(Icons.add_rounded, 1, 'More'),
          ],
        ),
      ),
    );
  }
}
