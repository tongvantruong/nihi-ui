// ---nihi
// title: Dial Knob
// description: A round knob that turns with the finger and lights up the marks it passes.
// category: inputs
// tags: knob, dial, volume, temperature, thermostat, rotary, audio, smart home
// use: Smart home and audio controls, where a round control matches the real device.
// avoid: Precision matters, or space is tight. Use Elastic Slider.
// keys: Arrow Right or Up = One step more | Arrow Left or Down = One step less
// a11y: One adjustable control, usable without a circular gesture.
// motion: The pointer follows the finger's angle and springs onto the nearest step.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// A knob for a value between [min] and [max].
///
/// ```dart
/// DialKnob(
///   value: degrees,
///   min: 14,
///   max: 28,
///   semanticLabel: 'Temperature',
///   formatValue: (value) => '${value.round()}°',
///   onChanged: (value) => setState(() => degrees = value),
/// )
/// ```
class DialKnob extends StatefulWidget {
  /// Creates a knob.
  const DialKnob({
    super.key,
    required this.value,
    required this.onChanged,
    required this.semanticLabel,
    this.min = 0,
    this.max = 100,
    this.steps = 28,
    this.size = 220,
    this.formatValue,
  });

  /// The current value.
  final double value;

  /// Called with the value of each new step.
  final ValueChanged<double> onChanged;

  /// What the knob controls, read by screen readers.
  final String semanticLabel;

  /// Value at the lower left.
  final double min;

  /// Value at the lower right.
  final double max;

  /// Number of steps between [min] and [max].
  final int steps;

  /// Diameter.
  final double size;

  /// Turns the value into the text in the middle.
  final String Function(double value)? formatValue;

  @override
  State<DialKnob> createState() => _DialKnobState();
}

class _DialKnobState extends State<DialKnob> {
  static const double _sweep = math.pi * 1.5;
  bool _focused = false;

  /// Turn of the current drag, from 0 to 1, before rounding to a step.
  double _turn = 0;

  double get _unit =>
      ((widget.value - widget.min) / (widget.max - widget.min)).clamp(0.0, 1.0);

  double _stepped(double unit) {
    final step = (unit.clamp(0.0, 1.0) * widget.steps).round() / widget.steps;
    return widget.min + step * (widget.max - widget.min);
  }

  void _set(double unit) {
    final value = _stepped(unit);
    if ((value - widget.value).abs() < 1e-9) return;
    if (NiHiTheme.of(context).haptics) HapticFeedback.selectionClick();
    widget.onChanged(value);
  }

  void _nudge(int by) => _set(_unit + by / widget.steps);

  void _drag(DragUpdateDetails details) {
    final center = Offset(widget.size / 2, widget.size / 2);
    final now = details.localPosition - center;
    final before = now - details.delta;
    if (now.distance < 12 || before.distance < 12) return;
    var angle = now.direction - before.direction;
    if (angle > math.pi) angle -= math.pi * 2;
    if (angle < -math.pi) angle += math.pi * 2;
    _turn = (_turn + angle / _sweep).clamp(0.0, 1.0);
    _set(_turn);
  }

  String _text(double value) =>
      widget.formatValue?.call(value) ?? '${value.round()}';

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Semantics(
      slider: true,
      label: widget.semanticLabel,
      value: _text(widget.value),
      increasedValue: _text(_stepped(_unit + 1 / widget.steps)),
      decreasedValue: _text(_stepped(_unit - 1 / widget.steps)),
      onIncrease: () => _nudge(1),
      onDecrease: () => _nudge(-1),
      excludeSemantics: true,
      child: Focus(
        onFocusChange: (focused) => setState(() => _focused = focused),
        onKeyEvent: (_, event) {
          if (event is KeyUpEvent) return KeyEventResult.ignored;
          final by = switch (event.logicalKey) {
            LogicalKeyboardKey.arrowRight || LogicalKeyboardKey.arrowUp => 1,
            LogicalKeyboardKey.arrowLeft || LogicalKeyboardKey.arrowDown => -1,
            _ => 0,
          };
          if (by == 0) return KeyEventResult.ignored;
          _nudge(by);
          return KeyEventResult.handled;
        },
        child: GestureDetector(
          excludeFromSemantics: true,
          onPanDown: (_) => _turn = _unit,
          onPanUpdate: _drag,
          child: SpringBuilder(
            value: _unit,
            spring: theme.snappy,
            builder: (context, t, child) => CustomPaint(
              size: Size.square(widget.size),
              painter: _KnobPainter(t, widget.steps, theme, _focused),
              child: child,
            ),
            child: SizedBox.square(
              dimension: widget.size,
              child: Center(
                child: SizedBox(
                  width: widget.size * 0.4,
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(
                      _text(widget.value),
                      style: TextStyle(
                        color: theme.onSurface,
                        fontSize: 40,
                        letterSpacing: -1,
                        fontWeight: FontWeight.w500,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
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

class _KnobPainter extends CustomPainter {
  const _KnobPainter(this.t, this.steps, this.theme, this.focused);

  final double t;
  final int steps;
  final NiHiTheme theme;
  final bool focused;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final radius = size.width / 2;
    const start = math.pi * 0.75;
    double angle(double t) => start + _DialKnobState._sweep * t;
    for (var i = 0; i <= steps; i++) {
      final at = i / steps;
      final lit = ((t - at) * steps + 1).clamp(0.0, 1.0);
      canvas.drawLine(
        center + Offset.fromDirection(angle(at), radius - 3 - 3 * lit),
        center + Offset.fromDirection(angle(at), radius - 15),
        Paint()
          ..color = Color.lerp(
            theme.onSurface.withValues(alpha: 0.18),
            theme.accent,
            lit,
          )!
          ..strokeWidth = 3
          ..strokeCap = StrokeCap.round,
      );
    }
    final face = radius - 28;
    canvas.drawCircle(
      center + const Offset(0, 6),
      face,
      Paint()
        ..color = theme.shadow
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 10),
    );
    canvas.drawCircle(
      center,
      face,
      Paint()..color = Color.lerp(theme.surface, theme.onSurface, 0.05)!,
    );
    canvas.drawCircle(
      center,
      face,
      Paint()
        ..color = focused ? theme.onSurface : theme.line
        ..style = PaintingStyle.stroke
        ..strokeWidth = focused ? 2 : 1,
    );
    canvas.drawCircle(
      center + Offset.fromDirection(angle(t), face - 15),
      5.5,
      Paint()..color = theme.accent,
    );
  }

  @override
  bool shouldRepaint(_KnobPainter old) =>
      old.t != t ||
      old.steps != steps ||
      old.theme != theme ||
      old.focused != focused;
}
