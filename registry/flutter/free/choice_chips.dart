// ---nihi
// title: Choice Chips
// description: Filter chips for one or several choices, whose check mark pushes the text aside with a spring.
// category: selection
// tags: chips, filter, tags, multi select, toggle, categories, interests
// use: Short filters or interests that should all be visible.
// avoid: The options switch between screens. Use Spring Tabs.
// keys: Arrow Left or Right = Moves between chips, and picks it when only one can be on | Tab = Moves into and out of the chips | Space or Enter = Picks or clears the chip
// motion: A picked chip widens to fit its check mark.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// Chips that can be picked.
///
/// ```dart
/// ChoiceChips<String>(
///   options: const {'veg': 'Vegetarian', 'gf': 'Gluten free'},
///   selected: diets,
///   onChanged: (value) => setState(() => diets = value),
/// )
/// ```
class ChoiceChips<T> extends StatelessWidget {
  /// Creates the chips.
  const ChoiceChips({
    super.key,
    required this.options,
    required this.selected,
    required this.onChanged,
    this.multiple = true,
  });

  /// Labels by value, in reading order.
  final Map<T, String> options;

  /// The picked values.
  final Set<T> selected;

  /// Called with a new set of picked values.
  final ValueChanged<Set<T>> onChanged;

  /// Whether several can be picked at once.
  final bool multiple;

  void _toggle(T value) {
    if (!multiple) return onChanged({value});
    onChanged(
      selected.contains(value)
          ? ({...selected}..remove(value))
          : {...selected, value},
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return ArrowKeyGroup(
      axis: Axis.horizontal,
      selectOnMove: !multiple,
      child: Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          for (final MapEntry(key: value, value: label) in options.entries)
            Pressable(
              onTap: () => _toggle(value),
              semanticLabel: label,
              checked: selected.contains(value),
              inGroup: !multiple,
              radius: 22,
              haptics: true,
              child: SpringBuilder(
                value: selected.contains(value) ? 1 : 0,
                spring: theme.bouncy,
                builder: (context, t, _) {
                  final on = t.clamp(0.0, 1.0);
                  final color = Color.lerp(
                    theme.onSurface,
                    theme.onAccent,
                    on,
                  )!;
                  return Container(
                    constraints: const BoxConstraints(minHeight: 44),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: Color.lerp(theme.fill, theme.accent, on),
                      borderRadius: BorderRadius.circular(22),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        ClipRect(
                          child: Align(
                            alignment: AlignmentDirectional.centerStart,
                            widthFactor: t.clamp(0.0, 1.2),
                            child: Padding(
                              padding: const EdgeInsetsDirectional.only(end: 6),
                              child: Transform.scale(
                                scale: on,
                                child: Icon(
                                  Icons.check_rounded,
                                  size: 18,
                                  color: color,
                                ),
                              ),
                            ),
                          ),
                        ),
                        Flexible(
                          child: Text(
                            label,
                            style: TextStyle(
                              color: color,
                              fontSize: 15,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
        ],
      ),
    );
  }
}
