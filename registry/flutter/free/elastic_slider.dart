// ---nihi
// title: Elastic Slider
// description: A slider that thickens under the finger and stretches like rubber when dragged past either end.
// category: inputs
// tags: slider, range, volume, brightness, spring, rubber band, haptics
// use: Volume, brightness and other values where the feeling matters more than the number.
// avoid: People need an exact number. Use Quantity Stepper or Ruler Slider.
// keys: Arrow keys = Change the value
// a11y: Announced as a slider with its label and value.
// motion: The track thickens on touch and stretches past either end.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// A spring-driven slider with rubber-band ends.
///
/// It is controlled: update [value] when [onChanged] is called. Dragging is
/// relative, so grabbing the bar anywhere never makes the value jump, while a
/// tap moves to the tapped point. Arrow keys, Home and End work when focused.
///
/// ```dart
/// ElasticSlider(
///   value: volume,
///   semanticLabel: 'Volume',
///   onChanged: (value) => setState(() => volume = value),
/// )
/// ```
class ElasticSlider extends StatefulWidget {
  /// Creates a slider. Pass a null [onChanged] to disable it.
  const ElasticSlider({
    super.key,
    required this.value,
    required this.onChanged,
    this.onChangeEnd,
    this.min = 0,
    this.max = 1,
    this.divisions,
    this.semanticLabel,
    this.formatValue,
    this.activeColor,
    this.inactiveColor,
    this.focusNode,
  }) : assert(min < max),
       assert(value >= min && value <= max),
       assert(divisions == null || divisions > 0);

  /// The current value, between [min] and [max].
  final double value;

  /// Called while the value changes. Null disables the slider.
  final ValueChanged<double>? onChanged;

  /// Called once with the last value when a drag ends.
  final ValueChanged<double>? onChangeEnd;

  /// The lowest value.
  final double min;

  /// The highest value.
  final double max;

  /// Number of equal steps. Null allows any value.
  final int? divisions;

  /// What the slider controls, read by screen readers.
  final String? semanticLabel;

  /// Formats values for screen readers. Defaults to a percentage.
  final String Function(double value)? formatValue;

  /// Fill color. Defaults to [NiHiTheme.accent].
  final Color? activeColor;

  /// Color of the unfilled part. Defaults to a faded [NiHiTheme.track].
  final Color? inactiveColor;

  /// Optional focus node for keyboard control.
  final FocusNode? focusNode;

  @override
  State<ElasticSlider> createState() => _ElasticSliderState();
}

class _ElasticSliderState extends State<ElasticSlider>
    with TickerProviderStateMixin {
  /// Room on each side for the bar to stretch into, and its stretch limit.
  static const double _gutter = 16;

  /// Fill amount from 0 to 1.
  late final AnimationController _fill = AnimationController.unbounded(
    vsync: this,
    value: _fraction(widget.value),
  );

  /// Pixels stretched past an end: negative at the start, positive at the end.
  late final AnimationController _stretch = AnimationController.unbounded(
    vsync: this,
  );

  /// How far the bar is pressed, from 0 to 1.
  late final AnimationController _press = AnimationController.unbounded(
    vsync: this,
  );

  bool _dragging = false;
  bool _focused = false;

  /// Unclamped drag position in track fractions.
  double _raw = 0;
  double _lastSent = 0;

  bool get _enabled => widget.onChanged != null;
  bool get _animate => !MediaQuery.disableAnimationsOf(context);
  bool get _rtl => Directionality.of(context) == TextDirection.rtl;

  double _fraction(double value) =>
      (value - widget.min) / (widget.max - widget.min);

  double _snap(double fraction) {
    final clamped = fraction.clamp(0.0, 1.0);
    final divisions = widget.divisions;
    return divisions == null
        ? clamped
        : (clamped * divisions).round() / divisions;
  }

  double _valueAt(double fraction) =>
      widget.min + _snap(fraction) * (widget.max - widget.min);

  /// Keyboard and screen reader increment, as a track fraction.
  double get _step => 1 / (widget.divisions ?? 20);

  @override
  void didUpdateWidget(ElasticSlider oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!_enabled && _dragging) _endDrag();
    if (!_dragging && _fraction(widget.value) != _fill.value) _settleFill();
  }

  @override
  void dispose() {
    _fill.dispose();
    _stretch.dispose();
    _press.dispose();
    super.dispose();
  }

  void _settleFill() => _fill.springTo(
    _fraction(widget.value),
    NiHiTheme.of(context).snappy,
    animate: _animate,
  );

  void _setPressed(bool pressed) => _press.springTo(
    pressed ? 1 : 0,
    NiHiTheme.of(context).snappy,
    animate: _animate,
  );

  void _send(double fraction) {
    final value = _valueAt(fraction);
    if (value == _lastSent) return;
    _lastSent = value;
    if (widget.divisions != null && NiHiTheme.of(context).haptics) {
      HapticFeedback.selectionClick();
    }
    widget.onChanged?.call(value);
  }

  /// Moves to [fraction] in one step, for taps, keys and screen readers.
  void _jumpTo(double fraction) {
    if (!_enabled) return;
    _lastSent = widget.value;
    final value = _valueAt(fraction);
    _send(fraction);
    widget.onChangeEnd?.call(value);
  }

  void _onDragStart(DragStartDetails details) {
    _dragging = true;
    _lastSent = widget.value;
    _fill.stop();
    _raw = _fill.value;
    _setPressed(true);
  }

  void _onDragUpdate(DragUpdateDetails details, double width) {
    final wasInside = _raw >= 0 && _raw <= 1;
    _raw += (_rtl ? -details.delta.dx : details.delta.dx) / width;
    final clamped = _raw.clamp(0.0, 1.0);
    _fill.value = clamped;

    // Resistance grows with distance and never exceeds the gutter.
    final past = (_raw - clamped) * width;
    _stretch.value = _animate
        ? past.sign * _gutter * (1 - 1 / (past.abs() * 0.4 / _gutter + 1))
        : 0;
    if (wasInside && past != 0 && NiHiTheme.of(context).haptics) {
      HapticFeedback.lightImpact();
    }
    _send(clamped);
  }

  void _endDrag() {
    if (!_dragging) return;
    _dragging = false;
    _setPressed(false);
    _stretch.springTo(0, NiHiTheme.of(context).bouncy, animate: _animate);
    widget.onChangeEnd?.call(_valueAt(_fill.value));
    // Lets the parent apply the last value before snapping to it.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && !_dragging) _settleFill();
    });
    WidgetsBinding.instance.scheduleFrame();
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (!_enabled || event is KeyUpEvent) return KeyEventResult.ignored;
    final current = _fraction(widget.value);
    final forward = _rtl ? -_step : _step;
    final target = switch (event.logicalKey) {
      LogicalKeyboardKey.arrowRight => current + forward,
      LogicalKeyboardKey.arrowLeft => current - forward,
      LogicalKeyboardKey.arrowUp => current + _step,
      LogicalKeyboardKey.arrowDown => current - _step,
      LogicalKeyboardKey.home => 0.0,
      LogicalKeyboardKey.end => 1.0,
      _ => null,
    };
    if (target == null) return KeyEventResult.ignored;
    _jumpTo(target);
    return KeyEventResult.handled;
  }

  String _describe(double fraction) {
    final value = _valueAt(fraction);
    return widget.formatValue?.call(value) ??
        '${(_fraction(value) * 100).round()}%';
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final current = _fraction(widget.value);
    return Semantics(
      container: true,
      slider: true,
      enabled: _enabled,
      label: widget.semanticLabel,
      value: _describe(current),
      increasedValue: _describe(current + _step),
      decreasedValue: _describe(current - _step),
      onIncrease: _enabled ? () => _jumpTo(current + _step) : null,
      onDecrease: _enabled ? () => _jumpTo(current - _step) : null,
      child: Focus(
        focusNode: widget.focusNode,
        canRequestFocus: _enabled,
        onKeyEvent: _onKey,
        onFocusChange: (focused) => setState(() => _focused = focused),
        child: MouseRegion(
          cursor: _enabled
              ? SystemMouseCursors.click
              : SystemMouseCursors.basic,
          child: LayoutBuilder(
            builder: (context, constraints) {
              final total = constraints.hasBoundedWidth
                  ? constraints.maxWidth
                  : 240.0;
              final width = math.max(1.0, total - _gutter * 2);
              return GestureDetector(
                behavior: HitTestBehavior.opaque,
                excludeFromSemantics: true,
                onTapDown: _enabled ? (_) => _setPressed(true) : null,
                onTapCancel: _enabled ? () => _setPressed(false) : null,
                onTapUp: _enabled
                    ? (details) {
                        _setPressed(false);
                        final x = (details.localPosition.dx - _gutter) / width;
                        _jumpTo(_rtl ? 1 - x : x);
                      }
                    : null,
                onHorizontalDragStart: _enabled ? _onDragStart : null,
                onHorizontalDragUpdate: _enabled
                    ? (details) => _onDragUpdate(details, width)
                    : null,
                onHorizontalDragEnd: _enabled ? (_) => _endDrag() : null,
                onHorizontalDragCancel: _enabled ? _endDrag : null,
                child: Opacity(
                  opacity: _enabled ? 1 : 0.4,
                  child: CustomPaint(
                    size: Size(total, 48),
                    painter: _SliderPainter(
                      fill: _fill,
                      stretch: _stretch,
                      press: _press,
                      active: widget.activeColor ?? theme.accent,
                      inactive:
                          widget.inactiveColor ??
                          theme.track.withValues(alpha: 0.35),
                      divisions: widget.divisions,
                      tick: theme.onSurface.withValues(alpha: 0.45),
                      focusRing:
                          _focused &&
                              FocusManager.instance.highlightMode ==
                                  FocusHighlightMode.traditional
                          ? theme.onSurface
                          : null,
                      rtl: _rtl,
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}

class _SliderPainter extends CustomPainter {
  _SliderPainter({
    required this.fill,
    required this.stretch,
    required this.press,
    required this.active,
    required this.inactive,
    required this.divisions,
    required this.tick,
    required this.focusRing,
    required this.rtl,
  }) : super(repaint: Listenable.merge([fill, stretch, press]));

  final Animation<double> fill;
  final Animation<double> stretch;
  final Animation<double> press;
  final Color active;
  final Color inactive;
  final int? divisions;
  final Color tick;
  final Color? focusRing;
  final bool rtl;

  @override
  void paint(Canvas canvas, Size size) {
    if (rtl) {
      canvas.translate(size.width, 0);
      canvas.scale(-1, 1);
    }
    const gutter = _ElasticSliderState._gutter;
    final pull = stretch.value;
    // The bar thins as it stretches, as if its volume stayed the same.
    final height = 14 + 8 * press.value - 6 * (pull.abs() / gutter);
    final bar = Rect.fromLTRB(
      gutter + math.min(0, pull),
      (size.height - height) / 2,
      size.width - gutter + math.max(0, pull),
      (size.height + height) / 2,
    );
    final shape = RRect.fromRectAndRadius(bar, Radius.circular(height / 2));

    canvas.save();
    canvas.clipRRect(shape);
    canvas.drawRect(bar, Paint()..color = inactive);
    canvas.drawRect(
      Rect.fromLTRB(
        bar.left,
        bar.top,
        bar.left + bar.width * fill.value.clamp(0.0, 1.0),
        bar.bottom,
      ),
      Paint()..color = active,
    );
    canvas.restore();

    // Ticks sit below the bar and drop out when they would run together.
    final steps = divisions;
    if (steps != null && bar.width / steps >= 8) {
      final paint = Paint()..color = tick;
      for (var i = 0; i <= steps; i++) {
        // Lines up with the edge of the fill, kept inside the rounded ends.
        final x = (bar.left + bar.width * i / steps).clamp(
          bar.left + 3,
          bar.right - 3,
        );
        canvas.drawCircle(Offset(x, size.height - 5), 1.5, paint);
      }
    }
    if (focusRing != null) {
      canvas.drawRRect(
        shape.inflate(4),
        Paint()
          ..color = focusRing!
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2,
      );
    }
  }

  @override
  bool shouldRepaint(_SliderPainter old) =>
      old.active != active ||
      old.inactive != inactive ||
      old.divisions != divisions ||
      old.tick != tick ||
      old.focusRing != focusRing ||
      old.rtl != rtl;
}
