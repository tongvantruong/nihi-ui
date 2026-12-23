// ---nihi
// title: Spring Line Chart
// description: A line chart you scrub. The crosshair glides between points, and the lines bend into their new shape when the data changes.
// category: charts
// tags: chart, line chart, graph, analytics, crosshair, tooltip, data visualization
// use: Trends over time with up to four lines.
// avoid: Comparing a few separate amounts. Use Bar Chart.
// keys: Arrow Left or Right = Moves between points
// a11y: One adjustable control that reads every point with all its values.
// motion: The crosshair glides, and lines bend into new data.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// One line of a [SpringLineChart].
@immutable
class ChartSeries {
  /// Creates a line.
  const ChartSeries({required this.name, required this.values, this.color});

  /// Shown in the legend and the tooltip.
  final String name;

  /// One value for each of [SpringLineChart.labels].
  final List<double> values;

  /// Line color. Defaults to the accent for the first line and a neutral
  /// color for the others.
  final Color? color;
}

/// A chart of one or more lines over the same points.
///
/// Drag across it, hover, tap, or use the arrow keys to read values. Change
/// [series] and [labels] to show another period; the lines spring into place,
/// also when the number of points differs.
///
/// ```dart
/// SizedBox(
///   height: 260,
///   child: SpringLineChart(
///     semanticLabel: 'Revenue',
///     labels: const ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
///     series: const [
///       ChartSeries(name: 'This week', values: [12, 18, 15, 22, 30]),
///       ChartSeries(name: 'Last week', values: [10, 11, 16, 14, 19]),
///     ],
///     formatValue: (value) => '\$${value.round()}k',
///   ),
/// )
/// ```
class SpringLineChart extends StatefulWidget {
  /// Creates a chart that fills its parent.
  const SpringLineChart({
    super.key,
    required this.semanticLabel,
    required this.labels,
    required this.series,
    this.formatValue = _defaultFormat,
    this.includeZero = true,
  });

  /// What the chart shows, read by screen readers.
  final String semanticLabel;

  /// Names of the points, from left to right. At least two.
  final List<String> labels;

  /// The lines. The first one is drawn on top and filled below.
  final List<ChartSeries> series;

  /// Writes a value for the axis and the tooltip.
  final String Function(double value) formatValue;

  /// Whether the vertical axis has to contain zero.
  final bool includeZero;

  static String _defaultFormat(double value) => value == value.roundToDouble()
      ? '${value.round()}'
      : value.toStringAsFixed(1);

  @override
  State<SpringLineChart> createState() => _SpringLineChartState();
}

/// The range of the vertical axis and the values written beside it.
class _Scale {
  _Scale(this.ticks);

  factory _Scale.of(SpringLineChart chart) {
    final values = [for (final s in chart.series) ...s.values];
    var low = values.reduce(math.min);
    var high = values.reduce(math.max);
    if (chart.includeZero) {
      low = math.min(low, 0);
      high = math.max(high, 0);
    }
    if (low == high) high = low + 1;
    // Rounds the step to 1, 2, 2.5 or 5 times a power of ten.
    final rough = (high - low) / 3;
    final power = math
        .pow(10, (math.log(rough) / math.ln10).floor())
        .toDouble();
    final step =
        power * [1, 2, 2.5, 5, 10].firstWhere((m) => m * power >= rough * 0.99);
    return _Scale([
      for (var i = (low / step).floor(); i <= (high / step - 1e-9).ceil(); i++)
        i * step,
    ]);
  }

  final List<double> ticks;

  double fraction(double value) =>
      (value - ticks.first) / (ticks.last - ticks.first);
}

class _SpringLineChartState extends State<SpringLineChart>
    with TickerProviderStateMixin {
  /// From the previous lines (0) to the current ones (1).
  late final AnimationController _morph = AnimationController.unbounded(
    vsync: this,
  );

  /// Crosshair position, in points.
  late final AnimationController _cursor = AnimationController.unbounded(
    vsync: this,
  );

  /// Crosshair opacity.
  late final AnimationController _shown = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 140),
  );

  late _Scale _scale;

  // Heights from 0 at the bottom of the axis to 1 at the top.
  late List<List<double>> _from;
  late List<List<double>> _to;

  int? _active;
  bool _focused = false;
  bool _started = false;

  int get _last => widget.labels.length - 1;

  bool get _animate => !MediaQuery.disableAnimationsOf(context);

  @override
  void initState() {
    super.initState();
    assert(_checkData());
    _readData();
    _from = [for (final line in _to) List.filled(line.length, 0)];
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    _morph.springTo(1, NiHiTheme.of(context).smooth, animate: _animate);
  }

  @override
  void didUpdateWidget(SpringLineChart oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.series == oldWidget.series &&
        widget.labels == oldWidget.labels &&
        widget.includeZero == oldWidget.includeZero) {
      return;
    }
    assert(_checkData());
    final before = _to;
    final shown = _heights();
    _readData();
    if (_active case final active? when active > _last) _hide();
    if ('$before' == '$_to') return;
    _from = [
      for (var s = 0; s < _to.length; s++)
        s < shown.length
            ? _resample(shown[s], _to[s].length)
            : List.filled(_to[s].length, 0),
    ];
    _morph.value = 0;
    _morph.springTo(
      1,
      NiHiTheme.of(context).smooth,
      velocity: 0,
      animate: _animate,
    );
  }

  @override
  void dispose() {
    _morph.dispose();
    _cursor.dispose();
    _shown.dispose();
    super.dispose();
  }

  bool _checkData() {
    assert(widget.labels.length >= 2, 'A line needs at least two points.');
    assert(widget.series.isNotEmpty, 'A chart needs at least one series.');
    for (final series in widget.series) {
      assert(
        series.values.length == widget.labels.length,
        'Series "${series.name}" needs one value for each label.',
      );
    }
    return true;
  }

  void _readData() {
    _scale = _Scale.of(widget);
    _to = [
      for (final series in widget.series)
        [for (final value in series.values) _scale.fraction(value)],
    ];
  }

  static List<double> _resample(List<double> line, int count) {
    if (line.length == count) return line;
    return [
      for (var i = 0; i < count; i++)
        () {
          final at = i / (count - 1) * (line.length - 1);
          final left = at.floor();
          final right = math.min(left + 1, line.length - 1);
          return line[left] + (line[right] - line[left]) * (at - left);
        }(),
    ];
  }

  /// The heights of every line right now.
  List<List<double>> _heights() => [
    for (var s = 0; s < _to.length; s++)
      [
        for (var i = 0; i < _to[s].length; i++)
          _from[s][i] + (_to[s][i] - _from[s][i]) * _morph.value,
      ],
  ];

  void _select(int index) {
    final target = index.clamp(0, _last);
    if (target == _active) return;
    final theme = NiHiTheme.of(context);
    if (_active == null) {
      _cursor.value = target.toDouble();
    } else {
      _cursor.springTo(target.toDouble(), theme.snappy, animate: _animate);
      if (theme.haptics) HapticFeedback.selectionClick();
    }
    _shown.forward();
    setState(() => _active = target);
  }

  void _hide() {
    _active = null;
    _shown.reverse();
  }

  void _selectAt(double x, _Plot plot) =>
      _select(((x - plot.rect.left) / plot.rect.width * _last).round());

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is KeyUpEvent) return KeyEventResult.ignored;
    switch (event.logicalKey) {
      case LogicalKeyboardKey.arrowRight:
        _select((_active ?? -1) + 1);
      case LogicalKeyboardKey.arrowLeft:
        _select((_active ?? _last + 1) - 1);
      case LogicalKeyboardKey.escape when _active != null:
        setState(_hide);
      default:
        return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  String _describe(int index) => [
    widget.labels[index],
    for (final series in widget.series)
      '${series.name} ${widget.formatValue(series.values[index])}',
  ].join(', ');

  Color _color(int series, NiHiTheme theme) =>
      widget.series[series].color ?? (series == 0 ? theme.accent : theme.track);

  Widget _buildLegend(NiHiTheme theme, TextStyle style) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: Wrap(
      spacing: 20,
      runSpacing: 6,
      children: [
        for (final (i, series) in widget.series.indexed)
          Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 8,
            children: [
              Container(
                width: 14,
                height: 4,
                decoration: BoxDecoration(
                  color: _color(i, theme),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              Flexible(child: Text(series.name, style: style)),
            ],
          ),
      ],
    ),
  );

  Widget _buildTooltip(int index, NiHiTheme theme, TextStyle style) {
    final light = style.copyWith(color: theme.surface);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: theme.onSurface,
        borderRadius: BorderRadius.circular(theme.radiusMedium - 4),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            widget.labels[index],
            style: light.copyWith(color: theme.surface.withValues(alpha: 0.75)),
          ),
          for (final series in widget.series)
            Text(
              widget.series.length == 1
                  ? widget.formatValue(series.values[index])
                  : '${series.name}  ${widget.formatValue(series.values[index])}',
              style: light.copyWith(
                fontWeight: FontWeight.w500,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final style = DefaultTextStyle.of(
      context,
    ).style.copyWith(color: theme.muted, fontSize: 13, height: 1.4);
    final active = _active;
    final ring =
        _focused &&
        FocusManager.instance.highlightMode == FocusHighlightMode.traditional;
    return Semantics(
      container: true,
      label: widget.semanticLabel,
      // Until a point is chosen, the latest one is the most telling.
      value: _describe(active ?? _last),
      increasedValue: _describe(math.min((active ?? -1) + 1, _last)),
      decreasedValue: _describe(math.max((active ?? _last + 1) - 1, 0)),
      onIncrease: () => _select((_active ?? -1) + 1),
      onDecrease: () => _select((_active ?? _last + 1) - 1),
      child: ExcludeSemantics(
        child: Focus(
          onKeyEvent: _onKey,
          onFocusChange: (focused) => setState(() => _focused = focused),
          child: Container(
            foregroundDecoration: ring
                ? BoxDecoration(
                    border: Border.all(color: theme.onSurface, width: 2),
                    borderRadius: BorderRadius.circular(theme.radiusSmall),
                  )
                : null,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (widget.series.length > 1) _buildLegend(theme, style),
                Expanded(
                  child: LayoutBuilder(
                    builder: (context, constraints) =>
                        _buildPlot(constraints.biggest, theme, style),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildPlot(Size size, NiHiTheme theme, TextStyle style) {
    final plot = _Plot.measure(
      size,
      ticks: [for (final tick in _scale.ticks) widget.formatValue(tick)],
      labels: widget.labels,
      style: style,
      scaler: MediaQuery.textScalerOf(context),
    );
    if (plot.rect.width < 8 || plot.rect.height < 8) return const SizedBox();
    // Keeps showing the last point while fading out.
    final shownIndex = (_active ?? _cursor.value.round()).clamp(0, _last);
    return MouseRegion(
      onHover: (event) => _selectAt(event.localPosition.dx, plot),
      onExit: (_) => setState(_hide),
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: (d) => _selectAt(d.localPosition.dx, plot),
        onHorizontalDragStart: (d) => _selectAt(d.localPosition.dx, plot),
        onHorizontalDragUpdate: (d) => _selectAt(d.localPosition.dx, plot),
        child: Stack(
          fit: StackFit.expand,
          clipBehavior: Clip.none,
          children: [
            RepaintBoundary(
              child: CustomPaint(
                painter: _ChartPainter(
                  state: this,
                  plot: plot,
                  grid: theme.onSurface.withValues(alpha: 0.1),
                  gap: theme.surface,
                  colors: [
                    for (var i = 0; i < widget.series.length; i++)
                      _color(i, theme),
                  ],
                ),
              ),
            ),
            IgnorePointer(
              child: FadeTransition(
                opacity: _shown,
                child: CustomSingleChildLayout(
                  delegate: _TooltipLayout(_cursor, plot, _last),
                  child: _buildTooltip(shownIndex, theme, style),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Where the lines go, and the laid out text around them.
class _Plot {
  _Plot(this.rect, this.ticks, this.labels, this.stride);

  factory _Plot.measure(
    Size size, {
    required List<String> ticks,
    required List<String> labels,
    required TextStyle style,
    required TextScaler scaler,
  }) {
    TextPainter layout(String text) => TextPainter(
      text: TextSpan(text: text, style: style),
      textDirection: TextDirection.ltr,
      textScaler: scaler,
      maxLines: 1,
    )..layout();
    final tickText = ticks.map(layout).toList();
    final labelText = labels.map(layout).toList();
    double widest(List<TextPainter> texts) =>
        texts.fold(0, (width, text) => math.max(width, text.width));
    final line = labelText.first.height;
    final rect = Rect.fromLTRB(
      widest(tickText) + 12,
      line / 2,
      size.width - 8,
      size.height - line - 10,
    );
    // Skips labels that would run into each other.
    final room = rect.width / (labels.length - 1);
    final stride = room <= 0
        ? labels.length
        : math.max(1, ((widest(labelText) + 12) / room).ceil());
    return _Plot(rect, tickText, labelText, stride);
  }

  final Rect rect;
  final List<TextPainter> ticks;
  final List<TextPainter> labels;

  /// Every how many points a label is written.
  final int stride;

  double x(double index, int last) => rect.left + rect.width * index / last;

  double y(double height) => rect.bottom - rect.height * height;
}

class _TooltipLayout extends SingleChildLayoutDelegate {
  _TooltipLayout(this.cursor, this.plot, this.last) : super(relayout: cursor);

  final Animation<double> cursor;
  final _Plot plot;
  final int last;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) =>
      constraints.loosen();

  @override
  Offset getPositionForChild(Size size, Size childSize) {
    // Beside the crosshair, on whichever side has more room.
    final x = plot.x(cursor.value, last);
    final t = ((x - plot.rect.left) / plot.rect.width).clamp(0.0, 1.0);
    final right = x + 14;
    final left = x - 14 - childSize.width;
    final side = Curves.easeInOut.transform(((t - 0.4) / 0.2).clamp(0, 1));
    return Offset(
      (right + (left - right) * side).clamp(
        0.0,
        math.max(0.0, size.width - childSize.width),
      ),
      0,
    );
  }

  @override
  bool shouldRelayout(_TooltipLayout old) =>
      old.plot != plot || old.last != last;
}

class _ChartPainter extends CustomPainter {
  _ChartPainter({
    required this.state,
    required this.plot,
    required this.grid,
    required this.gap,
    required this.colors,
  }) : super(
         repaint: Listenable.merge([state._morph, state._cursor, state._shown]),
       );

  final _SpringLineChartState state;
  final _Plot plot;
  final Color grid;
  final Color gap;
  final List<Color> colors;

  /// Slopes that never let the curve rise above or dip below its points.
  static List<double> _slopes(List<double> y) {
    final steps = [for (var i = 0; i < y.length - 1; i++) y[i + 1] - y[i]];
    return [
      for (var i = 0; i < y.length; i++)
        if (i == 0)
          steps.first
        else if (i == y.length - 1)
          steps.last
        else if (steps[i - 1] * steps[i] <= 0)
          0.0
        else
          2 * steps[i - 1] * steps[i] / (steps[i - 1] + steps[i]),
    ];
  }

  /// Height of the curve between two points.
  static double _heightAt(List<double> y, List<double> slopes, double x) {
    final i = x.floor().clamp(0, y.length - 2);
    final t = (x - i).clamp(0.0, 1.0);
    final (t2, t3) = (t * t, t * t * t);
    return (2 * t3 - 3 * t2 + 1) * y[i] +
        (t3 - 2 * t2 + t) * slopes[i] +
        (3 * t2 - 2 * t3) * y[i + 1] +
        (t3 - t2) * slopes[i + 1];
  }

  @override
  void paint(Canvas canvas, Size size) {
    final rect = plot.rect;
    final last = plot.labels.length - 1;
    final hairline = Paint()
      ..color = grid
      ..strokeWidth = 1;
    for (final (i, text) in plot.ticks.indexed) {
      final y = plot.y(i / (plot.ticks.length - 1));
      canvas.drawLine(Offset(rect.left, y), Offset(rect.right, y), hairline);
      text.paint(
        canvas,
        Offset(rect.left - 12 - text.width, y - text.height / 2),
      );
    }
    for (var i = 0; i <= last; i += plot.stride) {
      final text = plot.labels[i];
      final x = (plot.x(i.toDouble(), last) - text.width / 2).clamp(
        0.0,
        math.max<double>(0, size.width - text.width),
      );
      text.paint(canvas, Offset(x, size.height - text.height));
    }

    final shown = state._shown.value;
    final cursor = state._cursor.value.clamp(0.0, last.toDouble());
    final cursorX = plot.x(cursor, last);
    if (shown > 0) {
      canvas.drawLine(
        Offset(cursorX, rect.top),
        Offset(cursorX, rect.bottom),
        Paint()
          ..color = grid.withValues(alpha: 0.35 * shown)
          ..strokeWidth = 1.5,
      );
    }

    final heights = state._heights();
    for (var s = heights.length - 1; s >= 0; s--) {
      final y = heights[s];
      final slopes = _slopes(y);
      final path = Path()..moveTo(plot.x(0, last), plot.y(y.first));
      for (var i = 0; i < last; i++) {
        path.cubicTo(
          plot.x(i + 1 / 3, last),
          plot.y(y[i] + slopes[i] / 3),
          plot.x(i + 2 / 3, last),
          plot.y(y[i + 1] - slopes[i + 1] / 3),
          plot.x(i + 1.0, last),
          plot.y(y[i + 1]),
        );
      }
      if (s == 0) {
        canvas.drawPath(
          Path.from(path)
            ..lineTo(rect.right, rect.bottom)
            ..lineTo(rect.left, rect.bottom)
            ..close(),
          Paint()..color = colors[s].withValues(alpha: 0.1),
        );
      }
      canvas.drawPath(
        path,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round
          ..strokeWidth = s == 0 ? 3 : 2
          ..color = colors[s],
      );
      if (shown > 0) {
        final at = Offset(cursorX, plot.y(_heightAt(y, slopes, cursor)));
        canvas
          ..drawCircle(at, 8 * shown, Paint()..color = gap)
          ..drawCircle(at, 5 * shown, Paint()..color = colors[s]);
      }
    }
  }

  @override
  bool shouldRepaint(_ChartPainter old) => true;
}
