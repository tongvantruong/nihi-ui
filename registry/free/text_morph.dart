// ---nihi
// title: Text Morph
// description: Changes one text into another by moving the letters they share and fading the rest.
// category: effects
// tags: text animation, morph, letters, label, transition, button label
// use: A short label that changes with state, such as "Follow" to "Following".
// avoid: The texts are longer than a few words.
// a11y: Read as the new text only.
// motion: Shared letters slide to their new place with a spring.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// Text that turns into its next value letter by letter.
///
/// ```dart
/// TextMorph(following ? 'Following' : 'Follow')
/// ```
class TextMorph extends StatefulWidget {
  /// Creates a morphing text on one line.
  const TextMorph(this.text, {super.key, this.style});

  /// The current text.
  final String text;

  /// Text style.
  final TextStyle? style;

  @override
  State<TextMorph> createState() => _TextMorphState();
}

class _TextMorphState extends State<TextMorph>
    with SingleTickerProviderStateMixin {
  late final AnimationController _t = AnimationController.unbounded(
    vsync: this,
    value: 1,
  );
  String _before = '';

  @override
  void didUpdateWidget(TextMorph oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.text == widget.text) return;
    _before = oldWidget.text;
    _t.value = 0;
    _t.springTo(
      1,
      NiHiTheme.of(context).smooth,
      animate: !MediaQuery.disableAnimationsOf(context),
    );
  }

  @override
  void dispose() {
    _t.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final style = DefaultTextStyle.of(context).style.merge(widget.style);
    TextPainter layout(String text) => TextPainter(
      text: TextSpan(text: text, style: style),
      textDirection: Directionality.of(context),
      textScaler: MediaQuery.textScalerOf(context),
      maxLines: 1,
    )..layout();
    return Semantics(
      label: widget.text,
      child: AnimatedBuilder(
        animation: _t,
        builder: (context, _) {
          final from = layout(_before), to = layout(widget.text);
          final t = _t.value;
          final width = from.width + (to.width - from.width) * t;
          final size = Size(width < 0 ? 0 : width, to.height);
          from.dispose();
          to.dispose();
          return CustomPaint(
            size: size,
            painter: _MorphPainter(
              _before,
              widget.text,
              t,
              layout,
              style.color ?? NiHiTheme.of(context).onSurface,
            ),
          );
        },
      ),
    );
  }
}

class _MorphPainter extends CustomPainter {
  const _MorphPainter(this.from, this.to, this.t, this.layout, this.color);

  final String from;
  final String to;
  final double t;
  final TextPainter Function(String text) layout;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final before = layout(from), after = layout(to);
    double x(TextPainter painter, int i) =>
        painter.getOffsetForCaret(TextPosition(offset: i), Rect.zero).dx;
    void letter(String text, Offset at, double alpha) {
      if (alpha <= 0.01) return;
      final painter = layout(text);
      canvas.saveLayer(
        (at & painter.size).inflate(4),
        Paint()..color = Color.fromRGBO(0, 0, 0, alpha.clamp(0.0, 1.0)),
      );
      painter.paint(canvas, at);
      canvas.restore();
      painter.dispose();
    }

    if (t == 1) {
      after.paint(canvas, Offset.zero);
    } else {
      // Pairs equal letters from left to right.
      final used = <int>{};
      for (var i = 0; i < to.length; i++) {
        var match = -1;
        for (var j = 0; j < from.length; j++) {
          if (!used.contains(j) && from[j] == to[i]) {
            match = j;
            break;
          }
        }
        final end = x(after, i);
        if (match < 0) {
          letter(to[i], Offset(end, (1 - t) * 8), t);
        } else {
          used.add(match);
          final start = x(before, match);
          letter(to[i], Offset(start + (end - start) * t, 0), 1);
        }
      }
      for (var j = 0; j < from.length; j++) {
        if (!used.contains(j)) {
          letter(from[j], Offset(x(before, j), -t * 8), 1 - t * 1.6);
        }
      }
    }
    before.dispose();
    after.dispose();
  }

  @override
  bool shouldRepaint(_MorphPainter old) =>
      old.t != t || old.from != from || old.to != to || old.color != color;
}
