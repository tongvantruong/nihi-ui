// ---nihi
// title: Countdown
// description: Days, hours, minutes and seconds in tiles whose digits drop in as time runs out.
// category: display
// tags: countdown, timer, launch, sale, clock, deadline, event
// use: A real deadline, such as a sale or the start of an event.
// avoid: The deadline is made up to add pressure.
// a11y: Read as a sentence, and not again every second.
// motion: A digit only moves when it changes.
// ---

import 'dart:async';

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// Counts down to a moment.
///
/// ```dart
/// Countdown(until: sale.endsAt, onDone: refresh)
/// ```
class Countdown extends StatefulWidget {
  /// Creates a countdown.
  const Countdown({super.key, required this.until, this.onDone});

  /// The deadline.
  final DateTime until;

  /// Called once when it is reached.
  final VoidCallback? onDone;

  @override
  State<Countdown> createState() => _CountdownState();
}

class _CountdownState extends State<Countdown> {
  Timer? _tick;
  late Duration _left = _remaining();

  Duration _remaining() {
    final left = widget.until.difference(DateTime.now());
    return left.isNegative ? Duration.zero : left;
  }

  @override
  void initState() {
    super.initState();
    _schedule();
  }

  @override
  void didUpdateWidget(Countdown oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.until == widget.until) return;
    _left = _remaining();
    _schedule();
  }

  /// Wakes exactly when the next second starts, so it never drifts.
  void _schedule() {
    _tick?.cancel();
    if (_left == Duration.zero) return;
    _tick = Timer(Duration(milliseconds: _left.inMilliseconds % 1000 + 5), () {
      setState(() => _left = _remaining());
      if (_left == Duration.zero) widget.onDone?.call();
      _schedule();
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final parts = [
      if (_left.inDays > 0) (_left.inDays, 'days'),
      (_left.inHours % 24, 'hours'),
      (_left.inMinutes % 60, 'min'),
      (_left.inSeconds % 60, 'sec'),
    ];
    return Semantics(
      label: [
        for (final (value, unit) in parts.take(parts.length - 1))
          '$value $unit',
      ].join(' '),
      excludeSemantics: true,
      child: FittedBox(
        fit: BoxFit.scaleDown,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          spacing: 8,
          children: [
            for (final (value, unit) in parts) _tile(context, value, unit),
          ],
        ),
      ),
    );
  }

  Widget _tile(BuildContext context, int value, String unit) {
    final theme = NiHiTheme.of(context);
    final still = MediaQuery.disableAnimationsOf(context);
    return Container(
      constraints: const BoxConstraints(minWidth: 76),
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
      decoration: BoxDecoration(
        color: theme.fill,
        borderRadius: BorderRadius.circular(theme.radiusMedium),
      ),
      child: Column(
        children: [
          ClipRect(
            child: Row(
              mainAxisSize: MainAxisSize.min,
              textDirection: TextDirection.ltr,
              children: [
                for (final digit in '$value'.padLeft(2, '0').split(''))
                  AnimatedSwitcher(
                    duration: Duration(milliseconds: still ? 0 : 280),
                    switchInCurve: Curves.easeOutBack,
                    transitionBuilder: (child, animation) => FadeTransition(
                      opacity: animation,
                      child: SlideTransition(
                        position: animation.drive(
                          Tween(begin: const Offset(0, -0.7), end: Offset.zero),
                        ),
                        child: child,
                      ),
                    ),
                    child: Text(
                      digit,
                      key: ValueKey(digit),
                      style: TextStyle(
                        color: theme.onSurface,
                        fontSize: 34,
                        height: 1.2,
                        fontWeight: FontWeight.w500,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
                  ),
              ],
            ),
          ),
          Text(unit, style: TextStyle(color: theme.muted, fontSize: 14)),
        ],
      ),
    );
  }
}
