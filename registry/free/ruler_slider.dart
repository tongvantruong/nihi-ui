// ---nihi
// title: Ruler Slider
// description: A ruler that glides under a fixed needle with real momentum and always stops on a mark.
// category: inputs
// tags: ruler, slider, weight, height, measure, scale, momentum, fitness
// use: Exact values from a long range, such as body weight or height.
// avoid: A rough value is enough. Use Elastic Slider.
// keys: Arrow Right or Up = One mark more | Arrow Left or Down = One mark less
// a11y: One adjustable control that reads the value with its unit.
// motion: Keeps rolling after a flick, then settles on the nearest mark with a haptic tick for each one passed.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// Picks a value by sliding a ruler.
///
/// ```dart
/// RulerSlider(
///   value: weight,
///   min: 40,
///   max: 150,
///   step: 0.5,
///   unit: 'kg',
///   semanticLabel: 'Weight',
///   onChanged: (value) => setState(() => weight = value),
/// )
/// ```
class RulerSlider extends StatefulWidget {
  /// Creates a ruler.
  const RulerSlider({
    super.key,
    required this.value,
    required this.onChanged,
    required this.semanticLabel,
    this.min = 0,
    this.max = 100,
    this.step = 1,
    this.unit = '',
    this.majorEvery = 10,
  });

  /// The current value.
  final double value;

  /// Called for every mark that passes the needle.
  final ValueChanged<double> onChanged;

  /// What is measured, read by screen readers.
  final String semanticLabel;

  /// First mark.
  final double min;

  /// Last mark.
  final double max;

  /// Distance between marks.
  final double step;

  /// Shown after the value.
  final String unit;

  /// How many marks lie between two numbers.
  final int majorEvery;

  @override
  State<RulerSlider> createState() => _RulerSliderState();
}

class _RulerSliderState extends State<RulerSlider>
    with SingleTickerProviderStateMixin {
  static const double _gap = 11;

  /// Position under the needle, counted in marks.
  late final AnimationController _at = AnimationController.unbounded(
    vsync: this,
    value: (widget.value - widget.min) / widget.step,
  )..addListener(_report);
  bool _focused = false;
  bool _dragging = false;

  int get _last => ((widget.max - widget.min) / widget.step).round();

  @override
  void didUpdateWidget(RulerSlider oldWidget) {
    super.didUpdateWidget(oldWidget);
    final target = (widget.value - widget.min) / widget.step;
    if (!_dragging && !_at.isAnimating && (_at.value - target).abs() > 0.6) {
      _glide(target);
    }
  }

  @override
  void dispose() {
    _at.dispose();
    super.dispose();
  }

  double _valueAt(num mark) => widget.min + mark * widget.step;

  void _report() {
    final value = _valueAt(_at.value.round().clamp(0, _last));
    if ((value - widget.value).abs() < widget.step / 2) return;
    if (NiHiTheme.of(context).haptics) HapticFeedback.selectionClick();
    widget.onChanged(value);
  }

  void _glide(double mark, [double velocity = 0]) => _at.springTo(
    mark.roundToDouble().clamp(0, _last.toDouble()),
    NiHiTheme.of(context).smooth,
    velocity: velocity,
    animate: !MediaQuery.disableAnimationsOf(context),
  );

  void _nudge(int by) => _glide(_at.value.roundToDouble() + by);

  double _units(double dx) =>
      (Directionality.of(context) == TextDirection.rtl ? dx : -dx) / _gap;

  String _text(double value) {
    final digits = widget.step == widget.step.roundToDouble() ? 0 : 1;
    return '${value.toStringAsFixed(digits)} ${widget.unit}'.trim();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Semantics(
      slider: true,
      label: widget.semanticLabel,
      value: _text(widget.value),
      increasedValue: _text(math.min(widget.max, widget.value + widget.step)),
      decreasedValue: _text(math.max(widget.min, widget.value - widget.step)),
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
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: true,
          onHorizontalDragDown: (_) => _at.stop(),
          onHorizontalDragStart: (_) => _dragging = true,
          onHorizontalDragUpdate: (d) {
            final out = _at.value < 0 || _at.value > _last;
            _at.value += _units(d.delta.dx) * (out ? 0.3 : 1);
          },
          onHorizontalDragEnd: (d) {
            _dragging = false;
            final v = _units(d.velocity.pixelsPerSecond.dx);
            _glide(_at.value + v * 0.25, v);
          },
          onHorizontalDragCancel: () {
            _dragging = false;
            _glide(_at.value);
          },
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                _text(widget.value),
                style: TextStyle(
                  color: theme.onSurface,
                  fontSize: 36,
                  letterSpacing: -1,
                  fontWeight: FontWeight.w500,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
              const SizedBox(height: 8),
              Container(
                height: 84,
                foregroundDecoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(theme.radiusSmall),
                  border: _focused
                      ? Border.all(color: theme.onSurface, width: 2)
                      : null,
                ),
                child: CustomPaint(
                  size: Size.infinite,
                  painter: _RulerPainter(
                    at: _at,
                    last: _last,
                    major: widget.majorEvery,
                    label: (mark) => _valueAt(mark).toStringAsFixed(0),
                    theme: theme,
                    font: DefaultTextStyle.of(context).style.fontFamily,
                    rtl: Directionality.of(context) == TextDirection.rtl,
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

class _RulerPainter extends CustomPainter {
  _RulerPainter({
    required this.at,
    required this.last,
    required this.major,
    required this.label,
    required this.theme,
    required this.font,
    required this.rtl,
  }) : super(repaint: at);

  final Animation<double> at;
  final int last;
  final int major;
  final String Function(int mark) label;
  final NiHiTheme theme;
  final String? font;
  final bool rtl;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.clipRect(Offset.zero & size);
    const gap = _RulerSliderState._gap;
    final half = size.width / 2;
    final reach = (half / gap).ceil();
    for (
      var i = math.max(0, at.value.floor() - reach);
      i <= math.min(last, at.value.ceil() + reach);
      i++
    ) {
      final x = half + (i - at.value) * gap * (rtl ? -1 : 1);
      // Marks fade out toward both sides.
      final near = (1 - ((x - half) / half).abs()).clamp(0.0, 1.0);
      final isMajor = i % major == 0;
      canvas.drawLine(
        Offset(x, 6),
        Offset(x, isMajor ? 40 : 26),
        Paint()
          ..color = theme.onSurface.withValues(
            alpha: (isMajor ? 0.8 : 0.35) * near,
          )
          ..strokeWidth = 2
          ..strokeCap = StrokeCap.round,
      );
      if (!isMajor) continue;
      final text = TextPainter(
        text: TextSpan(
          text: label(i),
          style: TextStyle(
            color: theme.muted.withValues(alpha: near),
            fontSize: 14,
            fontFamily: font,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      text.paint(canvas, Offset(x - text.width / 2, 52));
      text.dispose();
    }
    canvas.drawLine(
      Offset(half, 2),
      Offset(half, 46),
      Paint()
        ..color = theme.accent
        ..strokeWidth = 4
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(_RulerPainter old) => true;
}
