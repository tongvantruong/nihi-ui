// ---nihi
// title: Split Bar
// description: One bar divided into colored parts with a legend, whose borders slide when the amounts change.
// category: charts
// tags: stacked bar, storage, usage, breakdown, budget, proportion, poll
// use: Storage or budget in little vertical space.
// avoid: There are more than six parts.
// a11y: The legend shows every name and amount as text.
// motion: Parts resize together with one spring, so the bar never shows gaps.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// A bar that shows how a total is divided.
///
/// ```dart
/// SplitBar(
///   total: 128,
///   formatValue: (gb) => '${gb.round()} GB',
///   parts: const {'Photos': 48, 'Apps': 31, 'Music': 12},
/// )
/// ```
class SplitBar extends StatelessWidget {
  /// Creates a bar.
  const SplitBar({
    super.key,
    required this.parts,
    this.total,
    this.formatValue,
    this.colors,
    this.height = 22,
  });

  /// Amounts by name.
  final Map<String, double> parts;

  /// The full width. Defaults to the sum of [parts], which leaves no rest.
  final double? total;

  /// Turns an amount into text.
  final String Function(double value)? formatValue;

  /// Part colors. Defaults to [NiHiTheme.series].
  final List<Color>? colors;

  /// Thickness.
  final double height;

  @override
  Widget build(BuildContext context) {
    assert(parts.length <= 6, 'Group small parts as "Other".');
    final theme = NiHiTheme.of(context);
    final colors = this.colors ?? theme.series;
    final sum = parts.values.fold(0.0, (a, b) => a + b);
    final whole = total ?? sum;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 14,
      children: [
        ExcludeSemantics(
          child: LayoutBuilder(
            builder: (context, constraints) => ClipRRect(
              borderRadius: BorderRadius.circular(7),
              child: Container(
                height: height,
                color: theme.fill,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    for (final (i, value) in parts.values.indexed)
                      SpringBuilder(
                        from: 0,
                        value: whole == 0 ? 0 : value / whole,
                        spring: const SpringDescription(
                          mass: 1,
                          stiffness: 120,
                          damping: 22,
                        ),
                        builder: (context, share, _) => Container(
                          width: constraints.maxWidth * share.clamp(0.0, 1.0),
                          padding: const EdgeInsetsDirectional.only(end: 2),
                          child: ColoredBox(color: colors[i % colors.length]),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
        Wrap(
          spacing: 18,
          runSpacing: 8,
          children: [
            for (final (i, entry) in parts.entries.indexed)
              MergeSemantics(
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  spacing: 8,
                  children: [
                    Container(
                      width: 11,
                      height: 11,
                      decoration: BoxDecoration(
                        color: colors[i % colors.length],
                        borderRadius: BorderRadius.circular(3.5),
                      ),
                    ),
                    Flexible(
                      child: Text.rich(
                        TextSpan(
                          text: '${entry.key} ',
                          children: [
                            TextSpan(
                              text:
                                  formatValue?.call(entry.value) ??
                                  '${entry.value.round()}',
                              style: TextStyle(color: theme.muted),
                            ),
                          ],
                        ),
                        style: TextStyle(color: theme.onSurface, fontSize: 15),
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ],
    );
  }
}
