// ---nihi
// title: Alphabet List
// description: A contact list with sticky letters and an A to Z strip that bulges under the finger.
// category: navigation
// tags: contacts, alphabet, index, section list, fast scroll, sticky header
// use: Long alphabetical lists such as contacts, countries or artists.
// avoid: The list has fewer than about thirty rows.
// keys: Letters = Jump to that letter's section | Tab = Reaches the A to Z strip | Arrow Up or Down = Next or previous letter on the strip
// a11y: The strip is one adjustable control that announces the letter it jumps to.
// motion: Letters near the finger swell outward in a wave.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// An alphabetical list with a letter strip at its edge.
///
/// Rows all have the same height, so jumping to a letter is instant however
/// long the list is.
///
/// ```dart
/// AlphabetList(
///   names: contacts.map((c) => c.name).toList(),
///   onTap: openContact,
/// )
/// ```
class AlphabetList extends StatefulWidget {
  /// Creates a list. [names] are sorted for you.
  const AlphabetList({super.key, required this.names, this.onTap});

  /// The rows.
  final List<String> names;

  /// Called with the tapped name.
  final ValueChanged<String>? onTap;

  @override
  State<AlphabetList> createState() => _AlphabetListState();
}

class _AlphabetListState extends State<AlphabetList> {
  final ScrollController _scroll = ScrollController();
  Map<String, List<String>> _sections = const {};
  int _letter = 0;
  double? _finger;

  @override
  void initState() {
    super.initState();
    _group();
    _scroll.addListener(_follow);
  }

  /// Marks the letter whose section is at the top while the list scrolls.
  void _follow() {
    if (_finger != null || !_scroll.hasClients) return;
    final row = _rowHeight(context);
    final header = _headerHeight(context);
    final top = _scroll.offset + 1;
    final atEnd = _scroll.offset >= _scroll.position.maxScrollExtent - 1;
    var start = 0.0;
    var current = 0;
    for (final (i, names) in _sections.values.indexed) {
      if (start > top) break;
      current = i;
      start += header + names.length * row;
    }
    // At the very end the last sections can't reach the top, so the last one wins.
    if (atEnd) current = _sections.length - 1;
    if (current != _letter) setState(() => _letter = current);
  }

  @override
  void didUpdateWidget(AlphabetList oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.names != widget.names) _group();
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  void _group() {
    final sorted = [...widget.names]
      ..sort((a, b) => a.toLowerCase().compareTo(b.toLowerCase()));
    final sections = <String, List<String>>{};
    for (final name in sorted) {
      final letter = name.isEmpty ? '#' : name[0].toUpperCase();
      (sections[letter] ??= []).add(name);
    }
    _sections = sections;
    _letter = 0;
  }

  /// Section letters grow with the text size, up to twice as large.
  TextScaler _headerScaler(BuildContext context) =>
      MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 2);

  double _headerHeight(BuildContext context) =>
      math.max(36, _headerScaler(context).scale(15) * 1.3 + 14);

  double _rowHeight(BuildContext context) =>
      math.max(52, MediaQuery.textScalerOf(context).scale(16) * 1.5 + 20);

  bool _stripFocused = false;

  /// A typed letter jumps to its section, or the next one that exists.
  KeyEventResult _onKey(FocusNode _, KeyEvent event) {
    if (event is KeyUpEvent) return KeyEventResult.ignored;
    final focused = FocusManager.instance.primaryFocus?.context;
    if (focused?.findAncestorWidgetOfExactType<EditableText>() != null) {
      return KeyEventResult.ignored;
    }
    if (_stripFocused) {
      if (event.logicalKey == LogicalKeyboardKey.arrowDown) {
        _jump(_letter + 1);
        return KeyEventResult.handled;
      }
      if (event.logicalKey == LogicalKeyboardKey.arrowUp) {
        _jump(_letter - 1);
        return KeyEventResult.handled;
      }
    }
    final char = event.character?.toUpperCase();
    if (char == null || char.length != 1 || char.trim().isEmpty) {
      return KeyEventResult.ignored;
    }
    final letters = _sections.keys.toList();
    final at = letters.indexWhere((l) => l.compareTo(char) >= 0);
    if (at < 0) return KeyEventResult.ignored;
    _jump(at);
    return KeyEventResult.handled;
  }

  void _jump(int letter) {
    final next = letter.clamp(0, _sections.length - 1);
    if (next == _letter && _finger == null) return;
    if (next != _letter && NiHiTheme.of(context).haptics) {
      HapticFeedback.selectionClick();
    }
    final row = _rowHeight(context);
    final header = _headerHeight(context);
    final offset = _sections.values
        .take(next)
        .fold(0.0, (sum, names) => sum + header + names.length * row);
    if (_scroll.hasClients) {
      _scroll.jumpTo(math.min(offset, _scroll.position.maxScrollExtent));
    }
    setState(() => _letter = next);
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final row = _rowHeight(context);
    final background = Theme.of(context).scaffoldBackgroundColor;
    return Focus(
      skipTraversal: true,
      canRequestFocus: false,
      onKeyEvent: _onKey,
      child: Row(
        children: [
          Expanded(
            child: CustomScrollView(
              controller: _scroll,
              slivers: [
                for (final MapEntry(key: letter, value: names)
                    in _sections.entries)
                  SliverMainAxisGroup(
                    slivers: [
                      PinnedHeaderSliver(
                        child: Semantics(
                          header: true,
                          child: Container(
                            height: _headerHeight(context),
                            color: background,
                            alignment: AlignmentDirectional.centerStart,
                            padding: const EdgeInsets.symmetric(horizontal: 20),
                            child: Text(
                              letter,
                              textScaler: _headerScaler(context),
                              style: TextStyle(
                                color: theme.muted,
                                fontSize: 15,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ),
                      ),
                      SliverFixedExtentList.builder(
                        itemExtent: row,
                        itemCount: names.length,
                        itemBuilder: (context, i) => InkWell(
                          onTap: widget.onTap == null
                              ? null
                              : () => widget.onTap!(names[i]),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 20),
                            child: Align(
                              alignment: AlignmentDirectional.centerStart,
                              child: Text(
                                names[i],
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  color: theme.onSurface,
                                  fontSize: 16,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
              ],
            ),
          ),
          if (_sections.isNotEmpty) _strip(theme),
        ],
      ),
    );
  }

  Widget _strip(NiHiTheme theme) {
    final letters = _sections.keys.toList();
    final still = MediaQuery.disableAnimationsOf(context);
    return Semantics(
      slider: true,
      label: 'Jump to letter',
      value: letters[_letter],
      increasedValue: letters[math.min(_letter + 1, letters.length - 1)],
      decreasedValue: letters[math.max(_letter - 1, 0)],
      onIncrease: () => _jump(_letter + 1),
      onDecrease: () => _jump(_letter - 1),
      excludeSemantics: true,
      child: Focus(
        onFocusChange: (on) => setState(() => _stripFocused = on),
        child: DecoratedBox(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: _stripFocused ? theme.accent : const Color(0x00000000),
              width: 2,
            ),
          ),
          child: LayoutBuilder(
            builder: (context, constraints) {
              final slot = math.min(
                20.0,
                constraints.maxHeight / letters.length,
              );
              final height = slot * letters.length;
              void touch(Offset at) {
                _finger = (at.dy - (constraints.maxHeight - height) / 2) / slot;
                _jump(_finger!.floor());
              }

              void release() => setState(() => _finger = null);
              return GestureDetector(
                behavior: HitTestBehavior.opaque,
                excludeFromSemantics: true,
                onVerticalDragDown: (d) => touch(d.localPosition),
                onVerticalDragUpdate: (d) => touch(d.localPosition),
                onVerticalDragEnd: (_) => release(),
                onVerticalDragCancel: release,
                child: SizedBox(
                  width: 44,
                  height: constraints.maxHeight,
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      for (final (i, letter) in letters.indexed)
                        Builder(
                          builder: (context) {
                            final finger = _finger;
                            final near = finger == null
                                ? 0.0
                                : math.exp(-math.pow(i + 0.5 - finger, 2) / 3);
                            final rtl =
                                Directionality.of(context) == TextDirection.rtl;
                            return AnimatedContainer(
                              duration: Duration(milliseconds: still ? 0 : 120),
                              curve: Curves.easeOut,
                              height: slot,
                              alignment: Alignment.center,
                              transformAlignment: Alignment.center,
                              transform: still
                                  ? null
                                  : (Matrix4.identity()
                                      ..translateByDouble(
                                        (rtl ? 34.0 : -34.0) * near,
                                        0,
                                        0,
                                        1,
                                      )
                                      ..scaleByDouble(
                                        1 + 0.9 * near,
                                        1 + 0.9 * near,
                                        1,
                                        1,
                                      )),
                              child: Text(
                                letter,
                                textScaler: TextScaler.noScaling,
                                style: TextStyle(
                                  color: i == _letter
                                      ? theme.accent
                                      : theme.muted,
                                  fontSize: math.min(13, slot * 0.8),
                                  height: 1,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            );
                          },
                        ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
