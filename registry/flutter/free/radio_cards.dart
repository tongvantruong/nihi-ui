// ---nihi
// title: Radio Cards
// description: Plan or option cards where a thick outline moves to the picked card.
// category: selection
// tags: radio, cards, plan, pricing, shipping, option, subscription
// use: Each option has a price or a short explanation, such as plans or delivery methods.
// avoid: The options are one word each. Use Choice Chips.
// keys: Arrow Up or Down = Picks the next or previous card | Tab = Moves into and out of the group | Space or Enter = Picks the focused card
// motion: The outline and check mark spring in on the picked card and out on the old one.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// One card of a [RadioCards].
@immutable
class RadioCard<T> {
  /// Creates a card.
  const RadioCard({
    required this.value,
    required this.title,
    this.description,
    this.trailing,
    this.icon,
  });

  /// What the card stands for.
  final T value;

  /// Main text.
  final String title;

  /// Smaller text under the title.
  final String? description;

  /// Text at the end, such as a price.
  final String? trailing;

  /// Icon at the start.
  final IconData? icon;
}

/// Cards where one can be picked.
///
/// ```dart
/// RadioCards<Plan>(
///   value: plan,
///   onChanged: (value) => setState(() => plan = value),
///   cards: const [
///     RadioCard(value: Plan.monthly, title: 'Monthly', trailing: '€6'),
///     RadioCard(value: Plan.yearly, title: 'Yearly', trailing: '€48'),
///   ],
/// )
/// ```
class RadioCards<T> extends StatelessWidget {
  /// Creates the cards.
  const RadioCards({
    super.key,
    required this.cards,
    required this.value,
    required this.onChanged,
  });

  /// The cards, in reading order.
  final List<RadioCard<T>> cards;

  /// The picked value.
  final T? value;

  /// Called with the requested value.
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return ArrowKeyGroup(
      axis: Axis.vertical,
      selectOnMove: true,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        spacing: 10,
        children: [
          for (final card in cards)
            Pressable(
              onTap: () => onChanged(card.value),
              semanticLabel: [
                card.title,
                ?card.trailing,
                ?card.description,
              ].join(', '),
              checked: card.value == value,
              inGroup: true,
              haptics: true,
              scale: 0.98,
              child: SpringBuilder(
                value: card.value == value ? 1 : 0,
                spring: theme.bouncy,
                builder: (context, t, child) {
                  final on = t.clamp(0.0, 1.0);
                  return Container(
                    constraints: const BoxConstraints(minHeight: 64),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 18,
                      vertical: 14,
                    ),
                    decoration: BoxDecoration(
                      color: theme.surface,
                      borderRadius: BorderRadius.circular(theme.radiusMedium),
                      border: Border.all(
                        color: Color.lerp(theme.line, theme.accent, on)!,
                        width: 1.5 + on,
                      ),
                    ),
                    child: Row(
                      spacing: 14,
                      children: [
                        Expanded(child: child!),
                        Transform.scale(
                          scale: t < 0 ? 0 : t,
                          child: Icon(
                            Icons.check_circle_rounded,
                            color: theme.accent,
                          ),
                        ),
                      ],
                    ),
                  );
                },
                child: _content(theme, card),
              ),
            ),
        ],
      ),
    );
  }

  Widget _content(NiHiTheme theme, RadioCard<T> card) {
    final title = TextStyle(
      color: theme.onSurface,
      fontSize: 16,
      fontWeight: FontWeight.w500,
    );
    return Row(
      spacing: 14,
      children: [
        if (card.icon != null) Icon(card.icon, color: theme.onSurface),
        // The price moves to its own line when the text is very large.
        Expanded(
          child: Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: 14,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 2,
                children: [
                  Text(card.title, style: title),
                  if (card.description != null)
                    Text(
                      card.description!,
                      style: TextStyle(color: theme.muted, fontSize: 14),
                    ),
                ],
              ),
              if (card.trailing != null) Text(card.trailing!, style: title),
            ],
          ),
        ),
      ],
    );
  }
}
