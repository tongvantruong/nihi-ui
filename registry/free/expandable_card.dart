// ---nihi
// title: Expandable Card
// description: A card that opens in place to show its details and turns its chevron over.
// category: cards
// tags: expand, card, details, collapse, show more, order, disclosure
// use: One item with extra detail that most people don't need.
// avoid: There are many of them in a list of questions. Use Spring Accordion.
// keys: Enter or Space = Opens or closes the card
// a11y: Announces whether it is expanded. Closed details can't be reached by accident.
// motion: The height springs open while the details fade in.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// A card with a header that shows or hides [details].
///
/// ```dart
/// ExpandableCard(
///   title: 'Order 1042',
///   subtitle: 'Arrives tomorrow',
///   details: const OrderLines(),
/// )
/// ```
class ExpandableCard extends StatefulWidget {
  /// Creates a card.
  const ExpandableCard({
    super.key,
    required this.title,
    required this.details,
    this.subtitle,
    this.leading,
    this.initiallyOpen = false,
  });

  /// Main text of the header.
  final String title;

  /// Smaller text under the title.
  final String? subtitle;

  /// Shown before the title.
  final Widget? leading;

  /// Shown while open.
  final Widget details;

  /// Whether it starts open.
  final bool initiallyOpen;

  @override
  State<ExpandableCard> createState() => _ExpandableCardState();
}

class _ExpandableCardState extends State<ExpandableCard> {
  late bool _open = widget.initiallyOpen;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return DecoratedBox(
      decoration: BoxDecoration(
        color: theme.surface,
        borderRadius: BorderRadius.circular(theme.radiusMedium),
        border: Border.all(color: theme.line),
      ),
      child: SpringBuilder(
        value: _open ? 1 : 0,
        builder: (context, t, details) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Pressable(
              onTap: () => setState(() => _open = !_open),
              semanticLabel: [widget.title, ?widget.subtitle].join(', '),
              expanded: _open,
              scale: 0.985,
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  spacing: 14,
                  children: [
                    ?widget.leading,
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            widget.title,
                            style: TextStyle(
                              color: theme.onSurface,
                              fontSize: 17,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          if (widget.subtitle != null)
                            Text(
                              widget.subtitle!,
                              style: TextStyle(
                                color: theme.muted,
                                fontSize: 15,
                              ),
                            ),
                        ],
                      ),
                    ),
                    Transform.rotate(
                      angle: t * 3.1416,
                      child: Icon(
                        Icons.expand_more_rounded,
                        color: theme.muted,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            if (_open || t > 0.001)
              ClipRect(
                child: Align(
                  alignment: Alignment.topCenter,
                  heightFactor: t.clamp(0.0, 1.0),
                  child: Opacity(
                    opacity: t.clamp(0.0, 1.0),
                    child: ExcludeSemantics(excluding: !_open, child: details),
                  ),
                ),
              ),
          ],
        ),
        child: SizedBox(
          width: double.infinity,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
            child: widget.details,
          ),
        ),
      ),
    );
  }
}
