// ---nihi
// title: Text Reveal
// description: A headline whose words rise into place one after another.
// category: effects
// tags: text animation, headline, reveal, stagger, words, title, intro
// use: One headline on a welcome or result screen.
// avoid: Body text, or anything people read often.
// a11y: Read as one sentence. Reduced motion shows the text at once.
// motion: Each word rises out of its own line 45 milliseconds after the one before it.
// ---

import 'package:flutter/material.dart';

import 'spring_builder.dart';

/// Text that arrives word by word.
///
/// ```dart
/// TextReveal(
///   'Good morning, Mara',
///   style: Theme.of(context).textTheme.headlineMedium,
/// )
/// ```
class TextReveal extends StatelessWidget {
  /// Creates a reveal. It plays when it is built, and again with a new key.
  const TextReveal(
    this.text, {
    super.key,
    this.style,
    this.alignment = WrapAlignment.start,
    this.stagger = const Duration(milliseconds: 45),
  });

  /// The headline.
  final String text;

  /// Text style.
  final TextStyle? style;

  /// How lines are aligned.
  final WrapAlignment alignment;

  /// Time between two words.
  final Duration stagger;

  @override
  Widget build(BuildContext context) {
    final style = DefaultTextStyle.of(context).style.merge(this.style);
    final space = (style.fontSize ?? 14) * 0.27;
    return Semantics(
      label: text,
      excludeSemantics: true,
      child: Wrap(
        alignment: alignment,
        spacing: MediaQuery.textScalerOf(context).scale(space),
        children: [
          for (final (i, word) in text.split(' ').indexed)
            ClipRect(
              child: SpringBuilder(
                from: 1,
                value: 0,
                delay: stagger * i,
                builder: (context, t, child) => FractionalTranslation(
                  translation: Offset(0, t),
                  child: child,
                ),
                child: Text(word, style: style),
              ),
            ),
        ],
      ),
    );
  }
}
