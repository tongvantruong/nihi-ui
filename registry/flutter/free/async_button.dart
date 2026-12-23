// ---nihi
// title: Async Button
// description: Runs a task and shows it in place, shrinking to a spinner and then a check mark, or a shake when it fails.
// category: buttons
// tags: button, loading, success, error, progress, submit, async, payment
// use: Sending a form or payment, where people wait for the result.
// avoid: The task takes more than a few seconds. Show a Progress Bar.
// keys: Enter or Space = Starts the task
// a11y: Each state is announced through a live region.
// motion: The capsule springs into a circle while it works and back when it is done. A failure shakes it.
// ---

import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

enum _Phase { idle, busy, done, failed }

/// A button that shows how its own task is going.
///
/// The task fails when the future returned by [onPressed] throws.
///
/// ```dart
/// AsyncButton(
///   label: 'Pay €24',
///   doneLabel: 'Paid',
///   onPressed: () => api.pay(order),
/// )
/// ```
class AsyncButton extends StatefulWidget {
  /// Creates a button around a task.
  const AsyncButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.doneLabel = 'Done',
    this.failedLabel = 'Try again',
    this.onError,
  });

  /// Text before the task starts.
  final String label;

  /// Text after it succeeded.
  final String doneLabel;

  /// Text after it failed.
  final String failedLabel;

  /// The task. Null disables the button.
  final Future<void> Function()? onPressed;

  /// Receives what the task threw.
  final void Function(Object error)? onError;

  @override
  State<AsyncButton> createState() => _AsyncButtonState();
}

class _AsyncButtonState extends State<AsyncButton> {
  _Phase _phase = _Phase.idle;
  int _shakes = 0;
  Timer? _reset;

  Future<void> _run() async {
    _reset?.cancel();
    setState(() => _phase = _Phase.busy);
    try {
      await widget.onPressed!();
      if (!mounted) return;
      if (NiHiTheme.of(context).haptics) {
        unawaited(HapticFeedback.mediumImpact());
      }
      setState(() => _phase = _Phase.done);
    } catch (error) {
      if (!mounted) return;
      if (NiHiTheme.of(context).haptics) {
        unawaited(HapticFeedback.heavyImpact());
      }
      setState(() {
        _phase = _Phase.failed;
        _shakes++;
      });
      widget.onError?.call(error);
    }
    _reset = Timer(const Duration(milliseconds: 2200), () {
      if (mounted) setState(() => _phase = _Phase.idle);
    });
  }

  @override
  void dispose() {
    _reset?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final busy = _phase == _Phase.busy;
    final (text, color, foreground) = switch (_phase) {
      _Phase.idle ||
      _Phase.busy => (widget.label, theme.accent, theme.onAccent),
      _Phase.done => (widget.doneLabel, theme.success, theme.surface),
      _Phase.failed => (widget.failedLabel, theme.danger, theme.surface),
    };
    final style = TextStyle(
      color: foreground,
      fontSize: 16,
      fontWeight: FontWeight.w500,
    );
    return Semantics(
      liveRegion: _phase != _Phase.idle,
      child: SpringBuilder(
        value: _shakes.toDouble(),
        spring: theme.snappy,
        builder: (context, t, child) => Transform.translate(
          offset: Offset(math.sin((t - _shakes) * math.pi * 6) * 9, 0),
          child: child,
        ),
        child: Pressable(
          onTap: busy || _phase == _Phase.done || widget.onPressed == null
              ? null
              : _run,
          semanticLabel: busy ? '${widget.label}, in progress' : text,
          radius: 26,
          child: Opacity(
            opacity: widget.onPressed == null ? 0.45 : 1,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 220),
              constraints: const BoxConstraints(minHeight: 52, minWidth: 52),
              decoration: BoxDecoration(
                color: color,
                borderRadius: BorderRadius.circular(26),
              ),
              child: SpringBuilder(
                value: busy ? 0 : 1,
                spring: theme.bouncy,
                builder: (context, open, child) => Stack(
                  alignment: Alignment.center,
                  children: [
                    ClipRect(
                      child: Align(
                        widthFactor: open.clamp(0.0, 1.15),
                        heightFactor: 1,
                        child: Opacity(
                          opacity: open.clamp(0.0, 1.0),
                          child: child,
                        ),
                      ),
                    ),
                    if (busy)
                      SizedBox.square(
                        dimension: 22,
                        child: CircularProgressIndicator(
                          strokeWidth: 2.5,
                          strokeCap: StrokeCap.round,
                          color: foreground,
                        ),
                      ),
                  ],
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 26,
                    vertical: 10,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    spacing: 8,
                    children: [
                      if (_phase == _Phase.done)
                        Icon(Icons.check_rounded, size: 20, color: foreground),
                      Flexible(child: Text(text, style: style)),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
