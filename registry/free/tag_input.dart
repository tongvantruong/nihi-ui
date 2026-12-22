// ---nihi
// title: Tag Input
// description: Turns typed words into chips that pop in, and removes them with a tap or backspace.
// category: inputs
// tags: tags, chips, input, labels, recipients, keywords, email
// use: Free-form lists such as labels, skills or recipients.
// avoid: The possible values are known. Use Choice Chips.
// keys: Enter or Comma = Adds the typed tag | Backspace = Removes the last tag when the text is empty
// a11y: Each chip is a button that says it removes the tag.
// motion: A new chip springs in at the end of the line.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// A text field that collects tags.
///
/// ```dart
/// TagInput(
///   tags: tags,
///   hint: 'Add a label',
///   onChanged: (value) => setState(() => tags = value),
/// )
/// ```
class TagInput extends StatefulWidget {
  /// Creates a tag input.
  const TagInput({
    super.key,
    required this.tags,
    required this.onChanged,
    this.hint = 'Add a tag',
  });

  /// The current tags.
  final List<String> tags;

  /// Called with a new list when a tag is added or removed.
  final ValueChanged<List<String>> onChanged;

  /// Shown while nothing is typed.
  final String hint;

  @override
  State<TagInput> createState() => _TagInputState();
}

class _TagInputState extends State<TagInput> {
  final TextEditingController _text = TextEditingController();
  late final FocusNode _focus = FocusNode(onKeyEvent: _onKey);

  @override
  void dispose() {
    _text.dispose();
    _focus.dispose();
    super.dispose();
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is KeyUpEvent ||
        event.logicalKey != LogicalKeyboardKey.backspace ||
        _text.text.isNotEmpty ||
        widget.tags.isEmpty) {
      return KeyEventResult.ignored;
    }
    _remove(widget.tags.last);
    return KeyEventResult.handled;
  }

  void _add(String text) {
    final tag = text.trim();
    _text.clear();
    if (tag.isEmpty || widget.tags.contains(tag)) return;
    widget.onChanged([...widget.tags, tag]);
  }

  void _remove(String tag) => widget.onChanged([
    for (final other in widget.tags)
      if (other != tag) other,
  ]);

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return GestureDetector(
      onTap: _focus.requestFocus,
      excludeFromSemantics: true,
      child: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: theme.fill,
          borderRadius: BorderRadius.circular(theme.radiusMedium),
        ),
        child: Wrap(
          spacing: 6,
          runSpacing: 6,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            for (final tag in widget.tags)
              SpringBuilder(
                key: ValueKey(tag),
                from: 0.6,
                value: 1,
                spring: theme.bouncy,
                builder: (context, t, child) =>
                    Transform.scale(scale: t, child: child),
                child: Pressable(
                  onTap: () => _remove(tag),
                  semanticLabel: 'Remove $tag',
                  radius: 22,
                  child: Container(
                    constraints: const BoxConstraints(minHeight: 44),
                    padding: const EdgeInsetsDirectional.only(
                      start: 16,
                      end: 10,
                    ),
                    decoration: BoxDecoration(
                      color: theme.accent,
                      borderRadius: BorderRadius.circular(22),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      spacing: 6,
                      children: [
                        Flexible(
                          child: Text(
                            tag,
                            style: TextStyle(
                              color: theme.onAccent,
                              fontSize: 15,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                        Icon(
                          Icons.close_rounded,
                          size: 17,
                          color: theme.onAccent,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 170),
              child: TextField(
                controller: _text,
                focusNode: _focus,
                textInputAction: TextInputAction.done,
                onSubmitted: (text) {
                  _add(text);
                  _focus.requestFocus();
                },
                onChanged: (text) {
                  if (text.endsWith(',')) {
                    _add(text.substring(0, text.length - 1));
                  }
                },
                cursorColor: theme.accent,
                style: TextStyle(color: theme.onSurface, fontSize: 16),
                decoration: InputDecoration(
                  isDense: true,
                  border: InputBorder.none,
                  hintText: widget.hint,
                  hintStyle: TextStyle(color: theme.muted),
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 12,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
