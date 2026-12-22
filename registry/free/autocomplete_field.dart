// ---nihi
// title: Autocomplete Field
// description: A text field with suggestions that unfold underneath and mark the letters that match.
// category: inputs
// tags: autocomplete, typeahead, suggestions, combobox, address, city, search
// use: Long lists people know by name, such as cities, airports or contacts.
// avoid: The list is short enough to read. Use Morph Select.
// keys: Arrow Down or Up = Moves through the suggestions | Enter = Picks the marked one | Escape = Hides the list
// a11y: The number of suggestions is announced as it changes.
// motion: The list unfolds with a spring and pushes the content under it down.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import 'spring_text_field.dart';

/// A text field that suggests from [options] while typing.
///
/// ```dart
/// AutocompleteField(
///   label: 'City',
///   options: cities,
///   onSelected: (city) => setState(() => this.city = city),
/// )
/// ```
class AutocompleteField extends StatefulWidget {
  /// Creates an autocomplete field.
  const AutocompleteField({
    super.key,
    required this.label,
    required this.options,
    required this.onSelected,
    this.maxSuggestions = 4,
  });

  /// Names the field.
  final String label;

  /// Everything that can be suggested.
  final List<String> options;

  /// Called with the picked option.
  final ValueChanged<String> onSelected;

  /// The most suggestions shown at once.
  final int maxSuggestions;

  @override
  State<AutocompleteField> createState() => _AutocompleteFieldState();
}

class _AutocompleteFieldState extends State<AutocompleteField> {
  final TextEditingController _text = TextEditingController();
  List<String> _found = const [];
  int _marked = 0;

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  void _search(String text) {
    final query = text.trim().toLowerCase();
    // Names that start with the query come first.
    final starts = <String>[], contains = <String>[];
    if (query.isNotEmpty) {
      for (final option in widget.options) {
        final at = option.toLowerCase().indexOf(query);
        if (at == 0) starts.add(option);
        if (at > 0) contains.add(option);
      }
    }
    setState(() {
      _found = [...starts, ...contains].take(widget.maxSuggestions).toList();
      _marked = 0;
    });
  }

  void _pick(String option) {
    _text.value = TextEditingValue(
      text: option,
      selection: TextSelection.collapsed(offset: option.length),
    );
    setState(() => _found = const []);
    widget.onSelected(option);
  }

  void _move(int by) {
    if (_found.isEmpty) return;
    setState(() => _marked = (_marked + by) % _found.length);
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.arrowDown): () => _move(1),
        const SingleActivator(LogicalKeyboardKey.arrowUp): () => _move(-1),
        const SingleActivator(LogicalKeyboardKey.escape): () =>
            setState(() => _found = const []),
      },
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          SpringTextField(
            label: widget.label,
            controller: _text,
            onChanged: _search,
            onSubmitted: (_) {
              if (_found.isNotEmpty) _pick(_found[_marked]);
            },
          ),
          Semantics(
            liveRegion: true,
            label: _found.isEmpty ? null : '${_found.length} suggestions',
            child: SpringBuilder(
              value: _found.isEmpty ? 0 : 1,
              builder: (context, t, child) => ClipRect(
                child: Align(
                  alignment: Alignment.topCenter,
                  heightFactor: t.clamp(0.0, 1.0),
                  child: Opacity(opacity: t.clamp(0.0, 1.0), child: child),
                ),
              ),
              child: Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Column(
                  children: [
                    for (final (i, option) in _found.indexed)
                      Pressable(
                        onTap: () => _pick(option),
                        semanticLabel: option,
                        selected: i == _marked,
                        radius: 12,
                        scale: 0.98,
                        child: Container(
                          width: double.infinity,
                          constraints: const BoxConstraints(minHeight: 48),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 12,
                          ),
                          decoration: BoxDecoration(
                            color: i == _marked ? theme.fill : null,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: _Match(option, _text.text.trim()),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Match extends StatelessWidget {
  const _Match(this.option, this.query);

  final String option;
  final String query;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final at = option.toLowerCase().indexOf(query.toLowerCase());
    final end = at + query.length;
    return Text.rich(
      TextSpan(
        style: TextStyle(color: theme.muted, fontSize: 16),
        children: at < 0 || end > option.length
            ? [TextSpan(text: option)]
            : [
                TextSpan(text: option.substring(0, at)),
                TextSpan(
                  text: option.substring(at, end),
                  style: TextStyle(
                    color: theme.onSurface,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                TextSpan(text: option.substring(end)),
              ],
      ),
    );
  }
}
