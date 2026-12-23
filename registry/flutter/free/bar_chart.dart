// ---nihi
// title: Bar Chart
// description: Bars that grow one after another and show their exact value when touched.
// category: charts
// tags: bar chart, column chart, compare, statistics, weekly, analytics
// use: Comparing up to about twelve amounts, such as days of a week.
// avoid: The values are a trend over many points. Use Spring Line Chart.
// keys: Arrow Left or Right = Moves between bars
// a11y: One adjustable control that reads each bar's name and value.
// motion: Bars rise in a wave and spring to new values. The touched bar keeps its color while the others fade.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// Vertical bars with labels under them.
///
/// ```dart
/// BarChart(
///   semanticLabel: 'Steps this week',
///   values: const {'Mon': 6200, 'Tue': 8100, 'Wed': 4300},
/// )
/// ```
class BarChart extends StatefulWidget {
  /// Creates a chart. Values must not be negative.
  const BarChart({
    super.key,
    required this.values,
    required this.semanticLabel,
    this.formatValue,
    this.color,
    this.height = 220,
  });

  /// Amounts by label, in reading order.
  final Map<String, double> values;

  /// What the chart shows, read by screen readers.
  final String semanticLabel;

  /// Turns an amount into text.
  final String Function(double value)? formatValue;

  /// Bar color. Defaults to the first color of [NiHiTheme.series].
  final Color? color;

  /// Total height.
  final double height;

  @override
  State<BarChart> createState() => _BarChartState();
}

class _BarChartState extends State<BarChart> {
  int? _picked;

  String _text(double value) =>
      widget.formatValue?.call(value) ?? '${value.round()}';

  void _pick(int? index) {
    if (index == _picked) return;
    if (index != null && NiHiTheme.of(context).haptics) {
      HapticFeedback.selectionClick();
    }
    setState(() => _picked = index);
  }

  void _move(int by) =>
      _pick(((_picked ?? -1) + by).clamp(0, widget.values.length - 1));

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final labels = widget.values.keys.toList();
    final values = widget.values.values.toList();
    if (values.isEmpty) return SizedBox(height: widget.height);
    final top = math.max(values.reduce(math.max), 1e-9);
    final color = widget.color ?? theme.series.first;
    String read(int i) => '${labels[i]}, ${_text(values[i])}';
    final at = _picked ?? 0;
    return Semantics(
      label: widget.semanticLabel,
      value: read(at),
      increasedValue: read(math.min(at + 1, values.length - 1)),
      decreasedValue: read(math.max(at - 1, 0)),
      onIncrease: () => _move(1),
      onDecrease: () => _move(-1),
      excludeSemantics: true,
      child: Focus(
        onFocusChange: (focused) => _pick(focused ? _picked ?? 0 : null),
        onKeyEvent: (_, event) {
          if (event is KeyUpEvent) return KeyEventResult.ignored;
          final by = switch (event.logicalKey) {
            LogicalKeyboardKey.arrowRight => 1,
            LogicalKeyboardKey.arrowLeft => -1,
            _ => 0,
          };
          if (by == 0) return KeyEventResult.ignored;
          _move(Directionality.of(context) == TextDirection.rtl ? -by : by);
          return KeyEventResult.handled;
        },
        child: LayoutBuilder(
          builder: (context, constraints) {
            final slot = constraints.maxWidth / values.length;
            int indexAt(Offset point) {
              final i = (point.dx / slot).floor().clamp(0, values.length - 1);
              return Directionality.of(context) == TextDirection.rtl
                  ? values.length - 1 - i
                  : i;
            }

            return MouseRegion(
              onHover: (e) => _pick(indexAt(e.localPosition)),
              onExit: (_) => _pick(null),
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                excludeFromSemantics: true,
                onTapDown: (d) => _pick(indexAt(d.localPosition)),
                onHorizontalDragUpdate: (d) => _pick(indexAt(d.localPosition)),
                child: SizedBox(
                  height: widget.height,
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      for (var i = 0; i < values.length; i++)
                        Expanded(
                          child: _bar(
                            theme,
                            i,
                            labels[i],
                            values[i],
                            values[i] / top,
                            color,
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _bar(
    NiHiTheme theme,
    int i,
    String label,
    double value,
    double share,
    Color color,
  ) {
    final picked = _picked == i;
    return Column(
      children: [
        SizedBox(
          height: 26,
          child: AnimatedOpacity(
            opacity: picked ? 1 : 0,
            duration: const Duration(milliseconds: 120),
            child: OverflowBox(
              maxWidth: 96,
              child: Text(
                _text(value),
                maxLines: 1,
                textScaler: MediaQuery.textScalerOf(
                  context,
                ).clamp(maxScaleFactor: 1.3),
                style: TextStyle(
                  color: theme.onSurface,
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
        ),
        Expanded(
          child: SpringBuilder(
            from: 0,
            value: share,
            delay: Duration(milliseconds: 35 * i),
            spring: const SpringDescription(
              mass: 1,
              stiffness: 170,
              damping: 18,
            ),
            builder: (context, t, child) => FractionallySizedBox(
              alignment: Alignment.bottomCenter,
              heightFactor: t.clamp(0.0, 1.0),
              child: child,
            ),
            child: AnimatedOpacity(
              opacity: _picked == null || picked ? 1 : 0.35,
              duration: const Duration(milliseconds: 160),
              child: Center(
                child: Container(
                  width: 24,
                  margin: const EdgeInsets.symmetric(horizontal: 1),
                  decoration: BoxDecoration(
                    color: color,
                    borderRadius: const BorderRadius.vertical(
                      top: Radius.circular(5),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
        Container(height: 1, color: theme.line),
        SizedBox(
          height: 28,
          child: Center(
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(
                label,
                style: TextStyle(
                  color: picked ? theme.onSurface : theme.muted,
                  fontSize: 14,
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
