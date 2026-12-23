// ---nihi
// title: Inline Edit
// description: Text that becomes a field where it stands, with save and cancel sliding in beside it.
// category: inputs
// tags: inline edit, rename, title, editable, text
// use: Renaming something in place, such as a list, file or profile name.
// avoid: Several values change together. Use a form.
// keys: Enter = Saves | Escape = Restores the old text
// a11y: The text is a button that says it can be edited.
// motion: The field's background fades in while the buttons spring in.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import 'spring_icon_button.dart';

/// Text that can be edited where it stands.
///
/// ```dart
/// InlineEdit(
///   value: name,
///   semanticLabel: 'List name',
///   onSaved: (value) => setState(() => name = value),
/// )
/// ```
class InlineEdit extends StatefulWidget {
  /// Creates an editable text.
  const InlineEdit({
    super.key,
    required this.value,
    required this.onSaved,
    required this.semanticLabel,
    this.style,
  });

  /// The current text.
  final String value;

  /// Called with the trimmed text. Empty text is never saved.
  final ValueChanged<String> onSaved;

  /// What the text is, read by screen readers.
  final String semanticLabel;

  /// Text style in both states.
  final TextStyle? style;

  @override
  State<InlineEdit> createState() => _InlineEditState();
}

class _InlineEditState extends State<InlineEdit> {
  final TextEditingController _text = TextEditingController();
  final FocusNode _focus = FocusNode();
  bool _editing = false;

  @override
  void dispose() {
    _text.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _start() {
    _text.value = TextEditingValue(
      text: widget.value,
      selection: TextSelection(
        baseOffset: 0,
        extentOffset: widget.value.length,
      ),
    );
    setState(() => _editing = true);
    _focus.requestFocus();
  }

  void _stop({required bool save}) {
    final text = _text.text.trim();
    if (save && text.isNotEmpty && text != widget.value) widget.onSaved(text);
    setState(() => _editing = false);
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final style = TextStyle(
      color: theme.onSurface,
      fontSize: 20,
      height: 1.3,
      fontWeight: FontWeight.w500,
    ).merge(widget.style);
    if (!_editing) {
      return Pressable(
        onTap: _start,
        semanticLabel: '${widget.semanticLabel}: ${widget.value}. Edit',
        radius: 12,
        scale: 0.98,
        child: Container(
          constraints: const BoxConstraints(minHeight: 48),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 10,
            children: [
              Flexible(child: Text(widget.value, style: style)),
              Icon(Icons.edit_outlined, size: 18, color: theme.muted),
            ],
          ),
        ),
      );
    }
    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.escape): () =>
            _stop(save: false),
      },
      child: Row(
        spacing: 6,
        children: [
          Expanded(
            child: Semantics(
              label: widget.semanticLabel,
              child: TextField(
                controller: _text,
                focusNode: _focus,
                textInputAction: TextInputAction.done,
                onSubmitted: (_) => _stop(save: true),
                cursorColor: theme.accent,
                style: style,
                decoration: InputDecoration(
                  isDense: true,
                  filled: true,
                  fillColor: theme.fill,
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 11,
                  ),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: BorderSide.none,
                  ),
                ),
              ),
            ),
          ),
          for (final (i, (icon, label, save)) in const [
            (Icons.check_rounded, 'Save', true),
            (Icons.close_rounded, 'Cancel', false),
          ].indexed)
            SpringBuilder(
              from: 0,
              value: 1,
              delay: Duration(milliseconds: i * 50),
              spring: theme.bouncy,
              builder: (context, t, child) =>
                  Transform.scale(scale: t, child: child),
              child: SpringIconButton(
                icon: icon,
                semanticLabel: label,
                filled: !save,
                selected: save ? true : null,
                onPressed: () => _stop(save: save),
              ),
            ),
        ],
      ),
    );
  }
}
