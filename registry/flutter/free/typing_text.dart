// ---nihi
// title: Typing Text
// description: Streams text in as if it were being typed, following live updates from an assistant.
// category: effects
// tags: typewriter, streaming, ai, chat, typing, assistant, llm
// use: Showing an assistant's answer while it arrives.
// avoid: The text is ready and people are waiting to read it.
// a11y: Screen readers get the full text, not one letter at a time.
// motion: Types faster when it falls behind, so it never lags far after the source.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';

import '../theme/nihi_theme.dart';

/// Text that types itself.
///
/// Pass a longer [text] at any time, and it continues where it was.
///
/// ```dart
/// TypingText(answerSoFar, onDone: showActions)
/// ```
class TypingText extends StatefulWidget {
  /// Creates a typing text.
  const TypingText(
    this.text, {
    super.key,
    this.style,
    this.charactersPerSecond = 45,
    this.onDone,
  });

  /// Everything received so far.
  final String text;

  /// Text style.
  final TextStyle? style;

  /// Slowest speed.
  final double charactersPerSecond;

  /// Called whenever it has caught up with [text].
  final VoidCallback? onDone;

  @override
  State<TypingText> createState() => _TypingTextState();
}

class _TypingTextState extends State<TypingText>
    with SingleTickerProviderStateMixin {
  late final Ticker _ticker = createTicker(_tick);
  Duration _before = Duration.zero;
  double _typed = 0;

  int get _length => widget.text.characters.length;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _start();
  }

  @override
  void didUpdateWidget(TypingText oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!widget.text.startsWith(oldWidget.text)) _typed = 0;
    _start();
  }

  void _start() {
    if (MediaQuery.disableAnimationsOf(context)) {
      _ticker.stop();
      _typed = _length.toDouble();
    } else if (!_ticker.isActive && _typed < _length) {
      _before = Duration.zero;
      _ticker.start();
    }
  }

  void _tick(Duration now) {
    final seconds = (now - _before).inMicroseconds / 1e6;
    _before = now;
    final behind = _length - _typed;
    final speed = math.max(widget.charactersPerSecond, behind * 1.2);
    setState(
      () => _typed = math.min(_length.toDouble(), _typed + speed * seconds),
    );
    if (_typed >= _length) {
      _ticker.stop();
      widget.onDone?.call();
    }
  }

  @override
  void dispose() {
    _ticker.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final style = TextStyle(
      color: theme.onSurface,
      fontSize: 17,
      height: 1.5,
    ).merge(widget.style);
    final typing = _typed < _length;
    return Text.rich(
      TextSpan(
        text: widget.text.characters.take(_typed.floor()).toString(),
        children: [
          if (typing)
            WidgetSpan(
              alignment: PlaceholderAlignment.middle,
              child: Container(
                width: 9,
                height: 9,
                margin: const EdgeInsetsDirectional.only(start: 4),
                decoration: BoxDecoration(
                  color: theme.accent,
                  shape: BoxShape.circle,
                ),
              ),
            ),
        ],
      ),
      style: style,
      semanticsLabel: widget.text,
    );
  }
}
