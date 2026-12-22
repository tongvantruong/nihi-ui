// ---nihi
// title: Stat Card
// description: One key figure that counts up, with its change against the last period and a small trend line.
// category: display
// tags: stat, metric, kpi, dashboard, card, trend, number, revenue
// use: The two to four figures that matter most on a dashboard.
// avoid: People need to read exact values over time. Use Spring Line Chart.
// a11y: Read as one sentence with the value and its change.
// motion: The figure counts up once while the trend line draws itself.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'sparkline.dart';
import 'spring_builder.dart';

/// A figure with its trend.
///
/// ```dart
/// StatCard(
///   label: 'Orders today',
///   value: 1284,
///   change: 0.12,
///   trend: ordersPerHour,
/// )
/// ```
class StatCard extends StatelessWidget {
  /// Creates a card.
  const StatCard({
    super.key,
    required this.label,
    required this.value,
    this.format,
    this.change,
    this.changeLabel = 'against last week',
    this.trend,
    this.lowerIsBetter = false,
  });

  /// What is measured.
  final String label;

  /// The figure.
  final double value;

  /// Turns the figure into text. Defaults to a whole number with commas.
  final String Function(double value)? format;

  /// Relative change, where 0.12 means 12% more.
  final double? change;

  /// What the change is compared with.
  final String changeLabel;

  /// Recent values, oldest first.
  final List<double>? trend;

  /// Draws a rise as bad news, as for waiting times.
  final bool lowerIsBetter;

  static String _whole(double value) => '${value.round()}'.replaceAllMapped(
    RegExp(r'\B(?=(\d{3})+$)'),
    (_) => ',',
  );

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final text = format ?? _whole;
    final change = this.change;
    final up = (change ?? 0) >= 0;
    final color = change == 0
        ? theme.muted
        : up != lowerIsBetter
        ? theme.success
        : theme.danger;
    final percent = change == null ? '' : '${(change.abs() * 100).round()}%';
    return Semantics(
      label: [
        '$label: ${text(value)}',
        if (change != null) '${up ? 'up' : 'down'} $percent $changeLabel',
      ].join(', '),
      excludeSemantics: true,
      child: Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: theme.surface,
          borderRadius: BorderRadius.circular(theme.radiusMedium),
          border: Border.all(color: theme.line),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(label, style: TextStyle(color: theme.muted, fontSize: 15)),
            const SizedBox(height: 4),
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: SpringBuilder(
                from: 0,
                value: value,
                spring: const SpringDescription(
                  mass: 1,
                  stiffness: 70,
                  damping: 17,
                ),
                builder: (context, shown, _) => FittedBox(
                  child: Text(
                    text(shown),
                    style: TextStyle(
                      color: theme.onSurface,
                      fontSize: 40,
                      height: 1.15,
                      letterSpacing: -1.4,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
              ),
            ),
            if (change != null)
              Wrap(
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Icon(
                    up
                        ? Icons.arrow_upward_rounded
                        : Icons.arrow_downward_rounded,
                    size: 16,
                    color: color,
                  ),
                  Text(
                    ' $percent ',
                    style: TextStyle(
                      color: color,
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  Text(
                    changeLabel,
                    style: TextStyle(color: theme.muted, fontSize: 15),
                  ),
                ],
              ),
            if (trend != null) ...[
              const SizedBox(height: 16),
              SizedBox(height: 52, child: Sparkline(values: trend!)),
            ],
          ],
        ),
      ),
    );
  }
}
