// ---nihi
// title: Color Swatches
// description: Round color choices with a ring that springs around the picked one.
// category: selection
// tags: color, swatch, picker, palette, variant, product, theme
// use: A fixed set of colors, such as product variants or label colors.
// avoid: People need any color they can imagine.
// keys: Tab = Moves between colors | Space or Enter = Picks the focused color
// a11y: Every color has a name, so the choice does not depend on seeing it.
// motion: The ring grows around the new color while the old ring closes.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// Colors where one can be picked.
///
/// ```dart
/// ColorSwatches(
///   colors: const {'Sand': Color(0xFFD9C7A3), 'Ink': Color(0xFF1C2733)},
///   value: color,
///   onChanged: (value) => setState(() => color = value),
/// )
/// ```
class ColorSwatches extends StatelessWidget {
  /// Creates the swatches.
  const ColorSwatches({
    super.key,
    required this.colors,
    required this.value,
    required this.onChanged,
    this.size = 34,
  });

  /// Colors by the name that screen readers say.
  final Map<String, Color> colors;

  /// The picked color.
  final Color? value;

  /// Called with the requested color.
  final ValueChanged<Color> onChanged;

  /// Diameter of each color. The tap target is always at least 48.
  final double size;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Wrap(
      children: [
        for (final MapEntry(key: name, value: color) in colors.entries)
          Pressable(
            onTap: () => onChanged(color),
            semanticLabel: name,
            checked: color == value,
            inGroup: true,
            radius: 24,
            scale: 0.88,
            haptics: true,
            child: SpringBuilder(
              value: color == value ? 1 : 0,
              spring: theme.bouncy,
              builder: (context, t, _) => SizedBox.square(
                dimension: size + 14 < 48 ? 48 : size + 14,
                child: Center(
                  child: Container(
                    width: size + 10 * t,
                    height: size + 10 * t,
                    padding: EdgeInsets.all((5 * t).clamp(0, 8)),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: theme.onSurface.withValues(
                          alpha: t.clamp(0.0, 1.0),
                        ),
                        width: 2,
                      ),
                    ),
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        color: color,
                        shape: BoxShape.circle,
                        border: Border.all(color: theme.line),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}
