// ---nihi
// title: Rolling Number
// description: A number whose digits roll like an odometer, up when it grows and down when it shrinks.
// category: display
// tags: number, counter, ticker, odometer, price, balance, statistic
// use: Prices, balances and counters that change while people watch.
// avoid: The number changes many times per second.
// a11y: Read as one number, never digit by digit.
// motion: Digits roll up when the number grows and down when it shrinks.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// Shows [value] and rolls to the new one whenever it changes.
///
/// [format] turns the value into text, for example to add separators or a
/// currency. Every digit in it must come from the value itself:
///
/// ```dart
/// RollingNumber(
///   value: minutes,
///   format: (v) => '${v ~/ 60}:${(v % 60).toString().padLeft(2, '0')}',
///   style: Theme.of(context).textTheme.displayMedium,
/// )
/// ```
class RollingNumber extends StatelessWidget {
  /// Creates a rolling number.
  const RollingNumber({
    super.key,
    required this.value,
    this.format,
    this.style,
  });

  /// The number to show.
  final int value;

  /// Turns the value into text. Defaults to plain digits.
  final String Function(int value)? format;

  /// Text style, merged with the ambient one.
  final TextStyle? style;

  @override
  Widget build(BuildContext context) {
    final text = format?.call(value) ?? '$value';
    final style = DefaultTextStyle.of(context).style.merge(this.style);

    // Every digit gets the width of the widest, so nothing shifts sideways.
    var cell = Size.zero;
    final painter = TextPainter(
      textDirection: TextDirection.ltr,
      textScaler: MediaQuery.textScalerOf(context),
    );
    for (var digit = 0; digit < 10; digit++) {
      painter
        ..text = TextSpan(text: '$digit', style: style)
        ..layout();
      cell = Size(
        math.max(cell.width, painter.width),
        math.max(cell.height, painter.height),
      );
    }
    painter.dispose();

    // Built from the right, so the ones stay the ones as digits are added.
    final cells = <Widget>[];
    var place = 0;
    for (final char in text.split('').reversed) {
      final digit = int.tryParse(char);
      if (digit == null) {
        cells.add(Text(char, key: ValueKey('$char$place'), style: style));
        continue;
      }
      cells.add(
        _Digit(
          key: ValueKey(place),
          value: value,
          digit: digit,
          size: cell,
          style: style,
        ),
      );
      place++;
    }

    final row = Row(
      mainAxisSize: MainAxisSize.min,
      textDirection: TextDirection.ltr,
      children: cells.reversed.toList(),
    );
    return Semantics(
      container: true,
      label: text,
      excludeSemantics: true,
      child: MediaQuery.disableAnimationsOf(context)
          ? row
          : AnimatedSize(
              duration: const Duration(milliseconds: 250),
              curve: Curves.easeOutCubic,
              clipBehavior: Clip.none,
              child: row,
            ),
    );
  }
}

class _Digit extends StatefulWidget {
  const _Digit({
    super.key,
    required this.value,
    required this.digit,
    required this.size,
    required this.style,
  });

  /// The whole number, which decides the rolling direction.
  final int value;
  final int digit;
  final Size size;
  final TextStyle style;

  @override
  State<_Digit> createState() => _DigitState();
}

class _DigitState extends State<_Digit> with SingleTickerProviderStateMixin {
  /// Wheel position in digits. Digit 7 shows at 7, 17, 27 and so on.
  late final AnimationController _wheel = AnimationController.unbounded(
    vsync: this,
    value: widget.digit.toDouble(),
  );
  late int _target = widget.digit;

  @override
  void didUpdateWidget(_Digit oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.digit == widget.digit) return;
    // Rolls to the next matching digit in the direction of change, so a big
    // jump doesn't spin the wheel hundreds of times.
    final up = widget.value.abs() >= oldWidget.value.abs();
    final distance = (widget.digit - _target) % 10;
    _target += up ? distance : distance - 10;
    _wheel.springTo(
      _target.toDouble(),
      NiHiTheme.of(context).smooth,
      animate: !MediaQuery.disableAnimationsOf(context),
    );
  }

  @override
  void dispose() {
    _wheel.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final Size(:width, :height) = widget.size;
    return SizedBox(
      width: width,
      height: height,
      child: ClipRect(
        child: AnimatedBuilder(
          animation: _wheel,
          builder: (context, _) {
            final lower = _wheel.value.floor();
            final progress = _wheel.value - lower;
            return Stack(
              children: [
                for (final (digit, offset) in [
                  (lower, -progress),
                  (lower + 1, 1 - progress),
                ])
                  Positioned(
                    left: 0,
                    right: 0,
                    top: offset * height,
                    height: height,
                    child: Text(
                      '${digit % 10}',
                      textAlign: TextAlign.center,
                      style: widget.style,
                    ),
                  ),
              ],
            );
          },
        ),
      ),
    );
  }
}
