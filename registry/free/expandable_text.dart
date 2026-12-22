// ---nihi
// title: Expandable Text
// description: Long text that is cut after a few lines and unrolls smoothly with "Read more".
// category: display
// tags: read more, text, truncate, description, collapse, bio, review
// use: Descriptions, bios and reviews above other content.
// avoid: The text is the main content of the screen. Show all of it.
// keys: Enter or Space = Unrolls or rolls up the text
// a11y: Screen readers get the full text right away.
// motion: The height springs open while the fade at the last line disappears.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// Text with a "Read more" button when it is too long.
///
/// ```dart
/// ExpandableText(listing.description, maxLines: 3)
/// ```
class ExpandableText extends StatefulWidget {
  /// Creates an expandable text.
  const ExpandableText(
    this.text, {
    super.key,
    this.maxLines = 3,
    this.style,
    this.moreLabel = 'Read more',
    this.lessLabel = 'Show less',
  });

  /// The full text.
  final String text;

  /// Lines shown at first.
  final int maxLines;

  /// Text style. Defaults to the ambient style at 16 pixels.
  final TextStyle? style;

  /// Text of the button while closed.
  final String moreLabel;

  /// Text of the button while open.
  final String lessLabel;

  @override
  State<ExpandableText> createState() => _ExpandableTextState();
}

class _ExpandableTextState extends State<ExpandableText> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final style = DefaultTextStyle.of(context).style
        .merge(TextStyle(color: theme.onSurface, fontSize: 16, height: 1.5))
        .merge(widget.style);
    return LayoutBuilder(
      builder: (context, constraints) {
        final painter = TextPainter(
          text: TextSpan(text: widget.text, style: style),
          textDirection: Directionality.of(context),
          textScaler: MediaQuery.textScalerOf(context),
        )..layout(maxWidth: constraints.maxWidth);
        final full = painter.height;
        final short = painter.preferredLineHeight * widget.maxLines;
        painter.dispose();
        final text = Text(widget.text, style: style);
        if (full <= short + 1) return text;
        return Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SpringBuilder(
              value: _open ? 1 : 0,
              builder: (context, t, child) {
                final open = t.clamp(0.0, 1.0);
                return ShaderMask(
                  blendMode: BlendMode.dstIn,
                  shaderCallback: (bounds) => LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    stops: const [0.45, 1],
                    colors: [
                      const Color(0xFF000000),
                      Color.fromRGBO(0, 0, 0, 0.15 + 0.85 * open),
                    ],
                  ).createShader(bounds),
                  child: ClipRect(
                    child: SizedBox(
                      height: short + (full - short) * open,
                      child: OverflowBox(
                        alignment: Alignment.topCenter,
                        maxHeight: full + 1,
                        child: child,
                      ),
                    ),
                  ),
                );
              },
              child: text,
            ),
            Pressable(
              onTap: () => setState(() => _open = !_open),
              semanticLabel: _open ? widget.lessLabel : widget.moreLabel,
              radius: 8,
              child: ConstrainedBox(
                constraints: const BoxConstraints(minHeight: 44, minWidth: 44),
                child: Align(
                  alignment: AlignmentDirectional.centerStart,
                  widthFactor: 1,
                  heightFactor: 1,
                  child: Text(
                    _open ? widget.lessLabel : widget.moreLabel,
                    style: style.copyWith(fontWeight: FontWeight.w600),
                  ),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}
