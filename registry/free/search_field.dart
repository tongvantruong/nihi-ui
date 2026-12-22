// ---nihi
// title: Search Field
// description: A search pill that shrinks to make room for a cancel button on focus and clears with one tap.
// category: inputs
// tags: search, search bar, input, filter, cancel, clear, find
// use: Searching or filtering a list at the top of a screen.
// avoid: You want to jump to screens and commands. Use Command Palette.
// keys: Escape = Clears the text and leaves the field | Enter = Submits the search
// motion: Cancel slides in while the pill gets shorter.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// A search box with a clear and a cancel button.
///
/// ```dart
/// SearchField(
///   hint: 'Search recipes',
///   onChanged: (query) => setState(() => this.query = query),
/// )
/// ```
class SearchField extends StatefulWidget {
  /// Creates a search field.
  const SearchField({
    super.key,
    required this.onChanged,
    this.controller,
    this.hint = 'Search',
    this.cancelLabel = 'Cancel',
    this.onSubmitted,
  });

  /// Called on every change, and with an empty text when cleared.
  final ValueChanged<String> onChanged;

  /// Holds the text. One is created when left out.
  final TextEditingController? controller;

  /// Shown while empty, and read as the field's name.
  final String hint;

  /// Text of the button that leaves the search.
  final String cancelLabel;

  /// Called when the search key is pressed.
  final ValueChanged<String>? onSubmitted;

  @override
  State<SearchField> createState() => _SearchFieldState();
}

class _SearchFieldState extends State<SearchField> {
  final FocusNode _focus = FocusNode();
  TextEditingController? _own;
  TextEditingController get _text =>
      widget.controller ?? (_own ??= TextEditingController());

  @override
  void dispose() {
    _focus.dispose();
    _own?.dispose();
    super.dispose();
  }

  void _clear() {
    _text.clear();
    widget.onChanged('');
  }

  void _cancel() {
    _clear();
    _focus.unfocus();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return CallbackShortcuts(
      bindings: {const SingleActivator(LogicalKeyboardKey.escape): _cancel},
      child: ListenableBuilder(
        listenable: Listenable.merge([_focus, _text]),
        builder: (context, _) {
          final open = _focus.hasFocus || _text.text.isNotEmpty;
          return Row(
            children: [
              Expanded(
                child: Container(
                  constraints: const BoxConstraints(minHeight: 48),
                  padding: const EdgeInsetsDirectional.only(start: 14, end: 2),
                  decoration: BoxDecoration(
                    color: theme.fill,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(
                      color: _focus.hasFocus
                          ? theme.accent
                          : theme.accent.withValues(alpha: 0),
                      width: 2,
                    ),
                  ),
                  child: Row(
                    spacing: 10,
                    children: [
                      Icon(Icons.search_rounded, size: 22, color: theme.muted),
                      Expanded(
                        child: TextField(
                          controller: _text,
                          focusNode: _focus,
                          onChanged: widget.onChanged,
                          onSubmitted: widget.onSubmitted,
                          textInputAction: TextInputAction.search,
                          cursorColor: theme.accent,
                          style: TextStyle(
                            color: theme.onSurface,
                            fontSize: 16,
                          ),
                          decoration: InputDecoration(
                            isDense: true,
                            border: InputBorder.none,
                            hintText: widget.hint,
                            hintStyle: TextStyle(color: theme.muted),
                            contentPadding: const EdgeInsets.symmetric(
                              vertical: 13,
                            ),
                          ),
                        ),
                      ),
                      if (_text.text.isNotEmpty)
                        SpringBuilder(
                          from: 0,
                          value: 1,
                          spring: theme.bouncy,
                          builder: (context, t, child) =>
                              Transform.scale(scale: t, child: child),
                          child: Pressable(
                            onTap: _clear,
                            semanticLabel: 'Clear text',
                            radius: 22,
                            child: SizedBox.square(
                              dimension: 44,
                              child: Icon(
                                Icons.cancel_rounded,
                                size: 20,
                                color: theme.muted,
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              SpringBuilder(
                value: open ? 1 : 0,
                builder: (context, t, child) => t <= 0
                    ? const SizedBox()
                    : ClipRect(
                        child: Align(
                          alignment: AlignmentDirectional.centerStart,
                          widthFactor: t.clamp(0.0, 1.0),
                          child: Opacity(
                            opacity: t.clamp(0.0, 1.0),
                            child: child,
                          ),
                        ),
                      ),
                child: Pressable(
                  onTap: _cancel,
                  semanticLabel: widget.cancelLabel,
                  child: Container(
                    constraints: const BoxConstraints(minHeight: 48),
                    padding: const EdgeInsetsDirectional.only(start: 14),
                    child: Center(
                      widthFactor: 1,
                      heightFactor: 1,
                      child: Text(
                        widget.cancelLabel,
                        style: TextStyle(
                          color: theme.onSurface,
                          fontSize: 16,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
