// ---nihi
// title: Donut Chart
// description: A ring of shares that opens clockwise, with a legend that highlights its part when tapped.
// category: charts
// tags: donut, pie, share, budget, storage, percentage, breakdown
// use: Two to six parts of one whole, such as a budget.
// avoid: The parts are close in size and must be compared. Use Bar Chart.
// keys: Arrow Up or Down = Moves between slices in the legend | Enter or Space = Highlights the focused slice
// a11y: The legend holds every name, value and share as text.
// motion: The ring opens once. A picked part grows outward.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// Parts of a whole.
///
/// ```dart
/// DonutChart(
///   centerLabel: 'Spent',
///   formatValue: (value) => '€${value.round()}',
///   parts: const {'Rent': 820, 'Food': 340, 'Travel': 190},
/// )
/// ```
class DonutChart extends StatefulWidget {
  /// Creates a chart. Use at most six parts and group the rest as "Other".
  const DonutChart({
    super.key,
    required this.parts,
    this.centerLabel = 'Total',
    this.formatValue,
    this.colors,
    this.size = 170,
  });

  /// Amounts by name, largest first.
  final Map<String, double> parts;

  /// Text under the total in the middle.
  final String centerLabel;

  /// Turns an amount into text.
  final String Function(double value)? formatValue;

  /// Part colors. Defaults to [NiHiTheme.series].
  final List<Color>? colors;

  /// Diameter of the ring.
  final double size;

  @override
  State<DonutChart> createState() => _DonutChartState();
}

class _DonutChartState extends State<DonutChart> {
  int? _picked;

  String _text(double value) =>
      widget.formatValue?.call(value) ?? '${value.round()}';

  @override
  Widget build(BuildContext context) {
    assert(widget.parts.length <= 6, 'Group small parts as "Other".');
    final theme = NiHiTheme.of(context);
    final colors = widget.colors ?? theme.series;
    final entries = widget.parts.entries.toList();
    final total = entries.fold(0.0, (sum, e) => sum + e.value);
    final picked = _picked;
    return Wrap(
      alignment: WrapAlignment.center,
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: 24,
      runSpacing: 20,
      children: [
        ExcludeSemantics(
          child: SizedBox.square(
            dimension: widget.size,
            child: Stack(
              alignment: Alignment.center,
              children: [
                SpringBuilder(
                  from: 0,
                  value: 1,
                  spring: const SpringDescription(
                    mass: 1,
                    stiffness: 60,
                    damping: 15,
                  ),
                  builder: (context, open, _) => SpringBuilder(
                    value: picked == null ? 0 : 1,
                    spring: theme.bouncy,
                    builder: (context, grow, _) => CustomPaint(
                      size: Size.square(widget.size),
                      painter: _DonutPainter(
                        shares: [
                          for (final e in entries)
                            total == 0 ? 0 : e.value / total,
                        ],
                        colors: colors,
                        open: open.clamp(0.0, 1.0),
                        picked: picked,
                        grow: grow,
                      ),
                    ),
                  ),
                ),
                SizedBox(
                  width: widget.size * 0.54,
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Column(
                      children: [
                        Text(
                          _text(picked == null ? total : entries[picked].value),
                          style: TextStyle(
                            color: theme.onSurface,
                            fontSize: 26,
                            letterSpacing: -0.6,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                        Text(
                          picked == null
                              ? widget.centerLabel
                              : entries[picked].key,
                          style: TextStyle(color: theme.muted, fontSize: 14),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 190),
          child: ArrowKeyGroup(
            axis: Axis.vertical,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (final (i, entry) in entries.indexed)
                  Pressable(
                    onTap: () =>
                        setState(() => _picked = _picked == i ? null : i),
                    semanticLabel:
                        '${entry.key}, ${_text(entry.value)}, '
                        '${total == 0 ? 0 : (entry.value / total * 100).round()}%',
                    selected: picked == i,
                    radius: 10,
                    scale: 0.98,
                    child: Container(
                      constraints: const BoxConstraints(minHeight: 44),
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      decoration: BoxDecoration(
                        color: picked == i ? theme.fill : null,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        spacing: 10,
                        children: [
                          Container(
                            width: 12,
                            height: 12,
                            decoration: BoxDecoration(
                              color: colors[i % colors.length],
                              borderRadius: BorderRadius.circular(4),
                            ),
                          ),
                          Expanded(
                            child: Text(
                              entry.key,
                              style: TextStyle(
                                color: theme.onSurface,
                                fontSize: 15,
                              ),
                            ),
                          ),
                          Text(
                            _text(entry.value),
                            style: TextStyle(color: theme.muted, fontSize: 15),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _DonutPainter extends CustomPainter {
  const _DonutPainter({
    required this.shares,
    required this.colors,
    required this.open,
    required this.picked,
    required this.grow,
  });

  final List<double> shares;
  final List<Color> colors;
  final double open;
  final int? picked;
  final double grow;

  @override
  void paint(Canvas canvas, Size size) {
    final width = size.width * 0.13;
    final rect = (Offset.zero & size).deflate(width / 2 + 6);
    // Two pixels of surface between neighbors.
    final gap = shares.length < 2 ? 0.0 : 2 / (rect.width / 2);
    var angle = -math.pi / 2;
    for (final (i, share) in shares.indexed) {
      final sweep = share * math.pi * 2 * open;
      final here = picked == i;
      canvas.drawArc(
        rect,
        angle + gap / 2,
        math.max(0, sweep - gap),
        false,
        Paint()
          ..color = colors[i % colors.length].withValues(
            alpha: picked == null || here ? 1 : 1 - 0.65 * grow.clamp(0.0, 1.0),
          )
          ..style = PaintingStyle.stroke
          ..strokeWidth = width + (here ? 8 * grow : 0),
      );
      angle += sweep;
    }
  }

  @override
  bool shouldRepaint(_DonutPainter old) => true;
}
