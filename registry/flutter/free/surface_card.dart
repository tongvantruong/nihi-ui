// ---nihi
// title: Surface Card
// description: A plain card for grouping content, with an optional title row. Tappable cards press down on a spring and keep correct button semantics.
// category: cards
// tags: card, surface, container, panel, section, tile, group, box
// use: Grouping related content on a screen: a summary, a lesson, an account, a settings block.
// avoid: A list of similar rows. Use Settings Group, or rows divided by lines.
// keys: Tab = Moves to a tappable card | Enter or Space = Opens it
// a11y: A tappable card is one button read by its title and subtitle. A plain card is not focusable, so its content reads as usual.
// motion: A tappable card shrinks slightly while pressed and springs back.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';

/// A card holding [child], with an optional header.
///
/// ```dart
/// SurfaceCard(
///   title: 'Today',
///   subtitle: '3 of 5 lessons',
///   onTap: openPlan,
///   child: progress,
/// )
/// ```
class SurfaceCard extends StatelessWidget {
  /// Creates a card.
  const SurfaceCard({
    super.key,
    this.child,
    this.title,
    this.subtitle,
    this.leading,
    this.trailing,
    this.onTap,
    this.padding = const EdgeInsets.all(16),
    this.raised = false,
    this.color,
  });

  /// The content under the header.
  final Widget? child;

  /// Header title.
  final String? title;

  /// Muted line under [title].
  final String? subtitle;

  /// Icon or avatar before the title.
  final Widget? leading;

  /// Widget after the title, such as a value or a chevron. A tappable card
  /// with no trailing widget shows a chevron.
  final Widget? trailing;

  /// Makes the whole card a button.
  final VoidCallback? onTap;

  /// Space inside the card.
  final EdgeInsetsGeometry padding;

  /// Adds a soft shadow instead of the hairline border.
  final bool raised;

  /// Background. Defaults to [NiHiTheme.surface].
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final hasHeader = title != null || leading != null || trailing != null;
    final end =
        trailing ??
        (onTap == null
            ? null
            : Icon(Icons.chevron_right_rounded, color: theme.muted, size: 22));
    final header = Row(
      children: [
        if (leading != null) ...[leading!, const SizedBox(width: 12)],
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (title != null)
                Text(
                  title!,
                  style: TextStyle(
                    color: theme.onSurface,
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                    height: 1.3,
                  ),
                ),
              if (subtitle != null)
                Text(
                  subtitle!,
                  style: TextStyle(
                    color: theme.muted,
                    fontSize: 14,
                    height: 1.35,
                  ),
                ),
            ],
          ),
        ),
        if (end != null) ...[const SizedBox(width: 12), end],
      ],
    );
    final body = Container(
      width: double.infinity,
      padding: padding,
      decoration: BoxDecoration(
        color: color ?? theme.surface,
        borderRadius: BorderRadius.circular(theme.radiusMedium),
        border: raised ? null : Border.all(color: theme.line),
        boxShadow: raised
            ? [
                BoxShadow(
                  color: theme.shadow,
                  blurRadius: 20,
                  offset: const Offset(0, 6),
                ),
              ]
            : null,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (hasHeader) header,
          if (hasHeader && child != null) const SizedBox(height: 12),
          ?child,
        ],
      ),
    );
    if (onTap == null) return body;
    return Pressable(
      onTap: onTap,
      semanticLabel: [title, subtitle].whereType<String>().join(', '),
      scale: 0.98,
      radius: theme.radiusMedium,
      child: body,
    );
  }
}
