// ---nihi
// title: Expanding Search
// description: A search icon that springs open into a full search field with focus and keyboard, then folds back when you are done.
// category: inputs
// tags: search, field, expand, morph, header, toolbar, filter, query
// use: A header or toolbar with little room, where search is one of several actions.
// avoid: Search is the main task of the screen. Show the field open from the start.
// keys: Escape = Clears and closes the field | Enter = Submits the query
// a11y: The icon is a "Search" button. Once open, the field is a text field and the trailing button reads "Clear search" or "Close search".
// motion: Width and corner radius spring together, overshooting a little as the field opens. Reduced motion opens and closes at once.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';

/// A search button that morphs into a search field.
///
/// It opens toward the start from its end edge and fills the width its parent
/// gives it. Losing focus with an empty field folds it back; with a query it
/// stays open so the results keep making sense.
///
/// ```dart
/// ExpandingSearch(
///   hintText: 'Search trips',
///   onChanged: (query) => setState(() => this.query = query),
///   onSubmitted: openResults,
/// )
/// ```
class ExpandingSearch extends StatefulWidget {
  /// Creates a collapsed search button.
  const ExpandingSearch({
    super.key,
    this.onChanged,
    this.onSubmitted,
    this.onOpenChanged,
    this.hintText = 'Search',
    this.semanticLabel = 'Search',
    this.size = 48,
    this.maxWidth = 360,
  });

  /// Called with the query on every change, and with an empty string when it
  /// is cleared.
  final ValueChanged<String>? onChanged;

  /// Called when the keyboard's search key or Enter is pressed.
  final ValueChanged<String>? onSubmitted;

  /// Called when the field opens or closes.
  final ValueChanged<bool>? onOpenChanged;

  /// Shown in the empty field.
  final String hintText;

  /// Label of the collapsed button, read by screen readers.
  final String semanticLabel;

  /// Height of the field and diameter of the collapsed button.
  final double size;

  /// Widest the open field gets when the parent allows more.
  final double maxWidth;

  @override
  State<ExpandingSearch> createState() => _ExpandingSearchState();
}

class _ExpandingSearchState extends State<ExpandingSearch>
    with SingleTickerProviderStateMixin {
  late final AnimationController _t = AnimationController.unbounded(
    vsync: this,
  );
  final TextEditingController _text = TextEditingController();
  final FocusNode _focus = FocusNode();
  bool _open = false;

  @override
  void initState() {
    super.initState();
    _focus.addListener(_focusChanged);
    _text.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _t.dispose();
    _text.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _focusChanged() {
    if (!_focus.hasFocus && _open && _text.text.isEmpty) _close();
  }

  void _move(bool open) {
    final theme = NiHiTheme.of(context);
    _t.springTo(
      open ? 1 : 0,
      open ? theme.bouncy : theme.snappy,
      animate: !MediaQuery.disableAnimationsOf(context),
    );
  }

  void _openField() {
    if (_open) return;
    setState(() => _open = true);
    _move(true);
    if (NiHiTheme.of(context).haptics) HapticFeedback.selectionClick();
    _focus.requestFocus();
    widget.onOpenChanged?.call(true);
  }

  void _close() {
    if (_text.text.isNotEmpty) {
      _text.clear();
      widget.onChanged?.call('');
    }
    if (!_open) return;
    setState(() => _open = false);
    _focus.unfocus();
    _move(false);
    widget.onOpenChanged?.call(false);
  }

  void _trailing() {
    if (!_open) return _openField();
    if (_text.text.isEmpty) return _close();
    _text.clear();
    widget.onChanged?.call('');
    _focus.requestFocus();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final size = widget.size;
    final hasText = _text.text.isNotEmpty;
    return LayoutBuilder(
      builder: (context, box) {
        final full = box.maxWidth.isFinite
            ? box.maxWidth.clamp(size, widget.maxWidth)
            : widget.maxWidth;
        return CallbackShortcuts(
          bindings: {const SingleActivator(LogicalKeyboardKey.escape): _close},
          child: Align(
            alignment: AlignmentDirectional.centerEnd,
            child: AnimatedBuilder(
              animation: _t,
              builder: (context, child) {
                final t = _t.value;
                final p = t.clamp(0.0, 1.0);
                // The spring may overshoot; the parent's width is the limit,
                // and a closing overshoot squeezes the button a little.
                final double limit = box.maxWidth.isFinite
                    ? box.maxWidth
                    : full + 24;
                // A parent narrower than the button (such as an empty first
                // layout) wins over the minimum.
                final low = math.min(size * 0.9, limit);
                final width = (size + (full - size) * t).clamp(low, limit);
                final radius = size / 2 + (theme.radiusMedium - size / 2) * p;
                return Container(
                  width: width,
                  height: size,
                  clipBehavior: Clip.antiAlias,
                  decoration: BoxDecoration(
                    color: theme.fill,
                    borderRadius: BorderRadius.circular(radius),
                  ),
                  child: OverflowBox(
                    alignment: AlignmentDirectional.centerEnd,
                    minWidth: full,
                    maxWidth: full,
                    child: Row(
                      children: [
                        SizedBox.square(
                          dimension: size,
                          child: Opacity(
                            opacity: p,
                            child: Icon(
                              Icons.search_rounded,
                              size: 22,
                              color: theme.muted,
                            ),
                          ),
                        ),
                        Expanded(
                          child: IgnorePointer(
                            ignoring: !_open,
                            child: Opacity(opacity: p, child: child),
                          ),
                        ),
                        SizedBox.square(
                          dimension: size,
                          child: Pressable(
                            onTap: _trailing,
                            radius: size / 2,
                            scale: 0.88,
                            semanticLabel: !_open
                                ? widget.semanticLabel
                                : hasText
                                ? 'Clear search'
                                : 'Close search',
                            child: Center(
                              child: AnimatedSwitcher(
                                duration:
                                    MediaQuery.disableAnimationsOf(context)
                                    ? Duration.zero
                                    : const Duration(milliseconds: 180),
                                transitionBuilder: (child, animation) =>
                                    ScaleTransition(
                                      scale: animation,
                                      child: FadeTransition(
                                        opacity: animation,
                                        child: child,
                                      ),
                                    ),
                                child: Icon(
                                  !_open
                                      ? Icons.search_rounded
                                      : hasText
                                      ? Icons.cancel_rounded
                                      : Icons.close_rounded,
                                  key: ValueKey('$_open$hasText'),
                                  size: 22,
                                  color: !_open || !hasText
                                      ? theme.onSurface
                                      : theme.muted,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
              child: ExcludeSemantics(
                excluding: !_open,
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
                    height: 1.25,
                  ),
                  decoration: InputDecoration.collapsed(
                    hintText: widget.hintText,
                    hintStyle: TextStyle(color: theme.muted, fontSize: 16),
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}
