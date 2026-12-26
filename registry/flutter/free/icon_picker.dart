// ---nihi
// title: Icon Picker
// description: A grid of icons to choose one from, such as a category for an expense. The chosen icon fills with its color and pops.
// category: selection
// tags: icon, picker, category, grid, emoji, symbol, choose, select, expense, label
// use: Picking an icon for a category, an account, a list or a habit.
// avoid: The icons mean nothing without words and there are only a few choices. Use Choice Chips with labels.
// keys: Arrow keys = Move between icons | Letters = Jump to an icon by its name | Tab = Moves into and out of the icons | Enter or Space = Chooses the focused icon
// a11y: Each icon is a selectable button read by its label, and the chosen one is selected.
// motion: The chosen icon pops on a bouncy spring while its circle fills in.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// One choice in an [IconPicker].
@immutable
class IconChoice<T> {
  /// Creates a choice.
  const IconChoice({
    required this.value,
    required this.icon,
    required this.label,
    this.color,
  });

  /// What [IconPicker.onChanged] reports.
  final T value;

  /// The icon to show.
  final IconData icon;

  /// Read by screen readers and shown under the icon when
  /// [IconPicker.showLabels] is true.
  final String label;

  /// Fill when chosen. Defaults to [NiHiTheme.accent].
  final Color? color;
}

/// A grid of [choices]; [value] is the chosen one.
///
/// ```dart
/// IconPicker<String>(
///   value: category,
///   onChanged: (v) => setState(() => category = v),
///   choices: const [
///     IconChoice(value: 'food', icon: Icons.restaurant, label: 'Food'),
///     IconChoice(value: 'travel', icon: Icons.flight, label: 'Travel'),
///   ],
/// )
/// ```
class IconPicker<T> extends StatelessWidget {
  /// Creates an icon picker.
  const IconPicker({
    super.key,
    required this.choices,
    required this.value,
    required this.onChanged,
    this.showLabels = true,
    this.cellSize = 64,
  });

  /// The icons to choose from.
  final List<IconChoice<T>> choices;

  /// The chosen value, or null for none.
  final T? value;

  /// Called with the tapped choice's value.
  final ValueChanged<T> onChanged;

  /// Whether labels show under the icons.
  final bool showLabels;

  /// Smallest cell width. Cells stretch to fill each row.
  final double cellSize;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    const gap = 8.0;
    return LayoutBuilder(
      builder: (context, box) {
        final width = box.maxWidth.isFinite
            ? box.maxWidth
            : 5 * (cellSize + gap);
        final columns = ((width + gap) / (cellSize + gap)).floor().clamp(
          1,
          1000,
        );
        final side = (width - gap * (columns - 1)) / columns;
        return ArrowKeyGroup(
          child: Wrap(
            spacing: gap,
            runSpacing: 12,
            children: [
              for (final choice in choices)
                SizedBox(
                  width: side,
                  child: _Choice(
                    choice: choice,
                    chosen: choice.value == value,
                    showLabel: showLabels,
                    theme: theme,
                    onTap: () => onChanged(choice.value),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class _Choice<T> extends StatelessWidget {
  const _Choice({
    required this.choice,
    required this.chosen,
    required this.showLabel,
    required this.theme,
    required this.onTap,
  });

  final IconChoice<T> choice;
  final bool chosen;
  final bool showLabel;
  final NiHiTheme theme;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final fill = choice.color ?? theme.accent;
    return Pressable(
      onTap: onTap,
      semanticLabel: choice.label,
      selected: chosen,
      radius: theme.radiusMedium,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            SpringBuilder(
              value: chosen ? 1 : 0,
              spring: theme.bouncy,
              builder: (context, t, _) {
                final shown = t.clamp(0.0, 1.0);
                return Transform.scale(
                  // Only the overshoot past 1 grows it, so the pop comes from the spring.
                  scale: 1 + (t - shown) * 0.8,
                  child: Container(
                    width: 52,
                    height: 52,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Color.lerp(theme.fill, fill, shown),
                    ),
                    child: Icon(
                      choice.icon,
                      size: 26,
                      color: Color.lerp(
                        theme.onSurface,
                        NiHiTheme.contentOn(fill),
                        shown,
                      ),
                    ),
                  ),
                );
              },
            ),
            if (showLabel) ...[
              const SizedBox(height: 6),
              Text(
                choice.label,
                maxLines: 2,
                textAlign: TextAlign.center,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: chosen ? theme.onSurface : theme.muted,
                  fontSize: 12,
                  height: 1.25,
                  fontWeight: chosen ? FontWeight.w600 : FontWeight.w500,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
