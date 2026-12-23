// ---nihi
// title: Range Slider
// description: Two handles on one track that push each other along, with an optional histogram behind them.
// category: inputs
// tags: range, slider, price filter, min max, histogram, filter
// use: Filtering by a span, such as price or departure time.
// avoid: Only one end matters. Use Elastic Slider.
// keys: Tab = Moves between the handles | Arrow keys = Moves the focused handle by 1%
// a11y: Each handle is its own slider with its own name and value.
// motion: A touched handle grows, and the bars inside the range fill with color.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// A slider with a lower and an upper handle.
///
/// ```dart
/// SpringRangeSlider(
///   values: RangeValues(minPrice, maxPrice),
///   max: 500,
///   formatValue: (value) => '€${value.round()}',
///   onChanged: (range) => setState(() {
///     minPrice = range.start;
///     maxPrice = range.end;
///   }),
/// )
/// ```
class SpringRangeSlider extends StatefulWidget {
  /// Creates a range slider.
  const SpringRangeSlider({
    super.key,
    required this.values,
    required this.onChanged,
    this.min = 0,
    this.max = 1,
    this.histogram,
    this.formatValue,
    this.startLabel = 'From',
    this.endLabel = 'To',
  });

  /// The current range.
  final RangeValues values;

  /// Called while a handle moves.
  final ValueChanged<RangeValues> onChanged;

  /// Value at the start of the track.
  final double min;

  /// Value at the end of the track.
  final double max;

  /// Relative amounts from [min] to [max], drawn as bars above the track.
  final List<double>? histogram;

  /// Turns a value into text for screen readers.
  final String Function(double value)? formatValue;

  /// Name of the lower handle.
  final String startLabel;

  /// Name of the upper handle.
  final String endLabel;

  @override
  State<SpringRangeSlider> createState() => _SpringRangeSliderState();
}

class _SpringRangeSliderState extends State<SpringRangeSlider> {
  static const double _handle = 48;
  int? _dragged;
  int? _focused;

  double get _span => widget.max - widget.min;

  void _move(int handle, double value) {
    final v = value.clamp(widget.min, widget.max);
    final RangeValues(:start, :end) = widget.values;
    final next = handle == 0
        ? RangeValues(v, v > end ? v : end)
        : RangeValues(v < start ? v : start, v);
    if (next != widget.values) widget.onChanged(next);
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final RangeValues(:start, :end) = widget.values;
    double unit(double value) => (value - widget.min) / _span;
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth - _handle;
        double toValue(double dx) => (rtl ? -dx : dx) / width * _span;
        return SizedBox(
          height: widget.histogram == null ? _handle : _handle + 64,
          child: Stack(
            alignment: Alignment.bottomCenter,
            children: [
              Positioned.fill(
                child: CustomPaint(
                  painter: _TrackPainter(
                    start: unit(start),
                    end: unit(end),
                    bars: widget.histogram,
                    theme: theme,
                    rtl: rtl,
                  ),
                ),
              ),
              for (final (i, value) in [start, end].indexed)
                PositionedDirectional(
                  start: width * unit(value),
                  bottom: 0,
                  child: _buildHandle(theme, i, value, toValue),
                ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildHandle(
    NiHiTheme theme,
    int i,
    double value,
    double Function(double dx) toValue,
  ) {
    String text(double v) =>
        widget.formatValue?.call(v) ??
        '${((v - widget.min) / _span * 100).round()}%';
    final step = _span / 100;
    void nudge(int by) => _move(i, value + by * step);
    final forward = Directionality.of(context) == TextDirection.rtl ? -1 : 1;
    return Semantics(
      slider: true,
      label: i == 0 ? widget.startLabel : widget.endLabel,
      value: text(value),
      increasedValue: text((value + step).clamp(widget.min, widget.max)),
      decreasedValue: text((value - step).clamp(widget.min, widget.max)),
      onIncrease: () => nudge(1),
      onDecrease: () => nudge(-1),
      child: Focus(
        onFocusChange: (focused) =>
            setState(() => _focused = focused ? i : null),
        onKeyEvent: (_, event) {
          if (event is KeyUpEvent) return KeyEventResult.ignored;
          final by = switch (event.logicalKey) {
            LogicalKeyboardKey.arrowRight => forward,
            LogicalKeyboardKey.arrowLeft => -forward,
            LogicalKeyboardKey.arrowUp => 1,
            LogicalKeyboardKey.arrowDown => -1,
            _ => 0,
          };
          if (by == 0) return KeyEventResult.ignored;
          nudge(by);
          return KeyEventResult.handled;
        },
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: true,
          onHorizontalDragDown: (_) => setState(() => _dragged = i),
          onHorizontalDragUpdate: (d) {
            final values = widget.values;
            _move(
              i,
              (i == 0 ? values.start : values.end) + toValue(d.delta.dx),
            );
          },
          onHorizontalDragEnd: (_) => setState(() => _dragged = null),
          onHorizontalDragCancel: () => setState(() => _dragged = null),
          child: SizedBox.square(
            dimension: _handle,
            child: Center(
              child: SpringBuilder(
                value: _dragged == i ? 1.25 : 1,
                spring: theme.bouncy,
                builder: (context, scale, child) =>
                    Transform.scale(scale: scale, child: child),
                child: Container(
                  width: 26,
                  height: 26,
                  decoration: BoxDecoration(
                    color: theme.thumb,
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: _focused == i ? theme.onSurface : theme.accent,
                      width: _focused == i ? 4 : 3,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: theme.shadow,
                        blurRadius: 6,
                        offset: const Offset(0, 2),
                      ),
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

class _TrackPainter extends CustomPainter {
  const _TrackPainter({
    required this.start,
    required this.end,
    required this.bars,
    required this.theme,
    required this.rtl,
  });

  final double start;
  final double end;
  final List<double>? bars;
  final NiHiTheme theme;
  final bool rtl;

  @override
  void paint(Canvas canvas, Size size) {
    if (rtl) {
      canvas.translate(size.width, 0);
      canvas.scale(-1, 1);
    }
    const inset = 24.0;
    final width = size.width - inset * 2;
    final y = size.height - 24;
    void track(double from, double to, Color color) => canvas.drawRRect(
      RRect.fromLTRBR(
        inset + width * from,
        y - 3,
        inset + width * to,
        y + 3,
        const Radius.circular(3),
      ),
      Paint()..color = color,
    );
    track(0, 1, theme.fill);
    track(start, end, theme.accent);
    final bars = this.bars;
    if (bars == null || bars.isEmpty) return;
    final top = bars.reduce((a, b) => a > b ? a : b);
    final slot = width / bars.length;
    for (final (i, bar) in bars.indexed) {
      final middle = (i + 0.5) / bars.length;
      final inside = middle >= start && middle <= end;
      final height = top == 0 ? 0.0 : bar / top * (y - 16);
      canvas.drawRRect(
        RRect.fromRectAndCorners(
          Rect.fromLTWH(
            inset + slot * i + 1,
            y - 12 - height,
            slot - 2,
            height,
          ),
          topLeft: const Radius.circular(3),
          topRight: const Radius.circular(3),
        ),
        Paint()
          ..color = inside
              ? theme.accent.withValues(alpha: 0.55)
              : theme.onSurface.withValues(alpha: 0.12),
      );
    }
  }

  @override
  bool shouldRepaint(_TrackPainter old) => true;
}
