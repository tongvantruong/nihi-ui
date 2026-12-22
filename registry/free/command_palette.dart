// ---nihi
// title: Command Palette
// description: Type a few letters to run anything. The highlight glides between results, the panel resizes to fit, and commands can open further lists.
// category: navigation
// tags: command palette, search, cmd k, spotlight, launcher, keyboard, menu, fuzzy
// use: Apps with many actions, on tablets, desktop or the web.
// avoid: A phone app with fewer than ten actions. Use Spring Nav Bar and Search Field.
// keys: Arrow Up or Down = Moves the highlight | Enter = Runs the command | Escape = Goes back or closes
// a11y: The highlighted result is announced while the text field keeps the focus.
// motion: The highlight glides, and the panel springs to the height of its results.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// Something a command palette can do.
@immutable
class Command {
  /// Creates a command that runs [onSelected], or opens [children].
  const Command({
    required this.title,
    this.icon,
    this.group,
    this.keywords = const [],
    this.shortcut,
    this.onSelected,
    this.children = const [],
  }) : assert(
         (onSelected == null) != (children.length == 0),
         'Give a command either onSelected or children.',
       );

  /// Name of the command.
  final String title;

  /// Shown before the title.
  final IconData? icon;

  /// Heading the command is listed under before the user types.
  final String? group;

  /// Other words that find this command.
  final List<String> keywords;

  /// Keyboard shortcut shown at the end, such as `⌘N`. Display only.
  final String? shortcut;

  /// Called after the palette closed.
  final VoidCallback? onSelected;

  /// Commands listed when this one is chosen.
  final List<Command> children;
}

/// Opens a searchable list of [commands] above the page.
///
/// Up and down move the highlight and Enter runs it. In a nested list, Escape
/// or Backspace in an empty field goes back. To open the palette with Cmd-K:
///
/// ```dart
/// CallbackShortcuts(
///   bindings: {
///     const SingleActivator(LogicalKeyboardKey.keyK, meta: true): () =>
///         showCommandPalette(
///           context: context,
///           commands: [
///             Command(
///               title: 'New project',
///               icon: Icons.add,
///               shortcut: '⌘N',
///               onSelected: createProject,
///             ),
///             Command(
///               title: 'Change theme',
///               icon: Icons.contrast,
///               children: [
///                 Command(title: 'Light', onSelected: useLight),
///                 Command(title: 'Dark', onSelected: useDark),
///               ],
///             ),
///           ],
///         ),
///   },
///   child: Focus(autofocus: true, child: page),
/// )
/// ```
Future<void> showCommandPalette({
  required BuildContext context,
  required List<Command> commands,
  String hint = 'Search commands',
  String emptyLabel = 'Nothing found',
  double maxWidth = 560,
}) async {
  final navigator = Navigator.of(context);
  final route = _PaletteRoute(
    commands: commands,
    hint: hint,
    emptyLabel: emptyLabel,
    maxWidth: maxWidth,
    theme: NiHiTheme.of(context),
    animate: !MediaQuery.disableAnimationsOf(context),
    closeLabel: MaterialLocalizations.of(context).modalBarrierDismissLabel,
    capturedThemes: InheritedTheme.capture(
      from: context,
      to: navigator.context,
    ),
  );
  final command = await navigator.push(route);
  command?.onSelected?.call();
}

/// Finds [query] in [text], as one piece or as letters in the same order.
///
/// Returns a score and the positions of the matching letters, or null.
(int, List<int>)? _match(String query, String text) {
  if (query.isEmpty) return (0, const []);
  final (q, t) = (query.toLowerCase(), text.toLowerCase());
  // Lowercasing can change the length of a few scripts' letters.
  if (t.length != text.length) return t.contains(q) ? (50, const []) : null;
  bool startsWord(int i) => i == 0 || t[i - 1] == ' ' || t[i - 1] == '-';
  final whole = [for (var i = t.indexOf(q); i >= 0; i = t.indexOf(q, i + 1)) i];
  if (whole.isNotEmpty) {
    final at = whole.firstWhere(startsWord, orElse: () => whole.first);
    final score = (startsWord(at) ? 300 : 200) - at;
    return (score, [for (var i = 0; i < q.length; i++) at + i]);
  }
  final hits = <int>[];
  var score = 100;
  var from = 0;
  for (final letter in q.split('')) {
    if (letter == ' ') continue;
    var at = t.indexOf(letter, from);
    if (at < 0) return null;
    // Prefers the start of a later word over the middle of this one.
    for (var i = at; i >= 0; i = t.indexOf(letter, i + 1)) {
      if (startsWord(i)) {
        final rest = q.substring(q.indexOf(letter) + 1);
        if (rest.isEmpty || t.indexOf(rest[0], i + 1) >= 0) at = i;
        break;
      }
    }
    score -= startsWord(at) ? 0 : at - from;
    hits.add(at);
    from = at + 1;
  }
  return (score, hits);
}

class _PaletteRoute extends PopupRoute<Command> {
  _PaletteRoute({
    required this.commands,
    required this.hint,
    required this.emptyLabel,
    required this.maxWidth,
    required this.theme,
    required this.animate,
    required this.closeLabel,
    required this.capturedThemes,
  });

  final List<Command> commands;
  final String hint;
  final String emptyLabel;
  final double maxWidth;
  final NiHiTheme theme;
  final bool animate;
  final String closeLabel;
  final CapturedThemes capturedThemes;

  @override
  bool get barrierDismissible => true;

  @override
  String get barrierLabel => closeLabel;

  @override
  Color? get barrierColor => null;

  @override
  Duration get transitionDuration =>
      animate ? const Duration(milliseconds: 250) : Duration.zero;

  @override
  AnimationController createAnimationController() =>
      AnimationController.unbounded(vsync: navigator!, debugLabel: 'Palette');

  @override
  Simulation createSimulation({required bool forward}) {
    final target = forward ? 1.0 : 0.0;
    return SpringSimulation(
      theme.snappy,
      animate ? controller!.value : target,
      target,
      animate ? controller!.velocity : 0,
      tolerance: const Tolerance(distance: 0.001, velocity: 0.01),
    );
  }

  @override
  Widget buildPage(
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
  ) => capturedThemes.wrap(_PalettePage(route: this, animation: animation));
}

/// A line in the list: a command, or a heading.
typedef _Row = ({
  Command? command,
  String? heading,
  List<int> hits,
  double top,
});

class _PalettePage extends StatefulWidget {
  const _PalettePage({required this.route, required this.animation});

  final _PaletteRoute route;
  final Animation<double> animation;

  @override
  State<_PalettePage> createState() => _PalettePageState();
}

class _PalettePageState extends State<_PalettePage>
    with TickerProviderStateMixin {
  final TextEditingController _query = TextEditingController();
  final ScrollController _scroll = ScrollController();

  /// Top of the highlight.
  late final AnimationController _highlight = AnimationController.unbounded(
    vsync: this,
  );

  /// Height of the list.
  late final AnimationController _height = AnimationController.unbounded(
    vsync: this,
  );

  /// Sideways slide when a nested list opens (1) or closes (-1), toward 0.
  late final AnimationController _slide = AnimationController.unbounded(
    vsync: this,
  );

  /// The nested lists that are open.
  final List<Command> _path = [];
  List<_Row> _rows = [];
  double _extent = 0;
  double _limit = 0;

  /// Index in [_rows] of the highlighted command, or -1.
  int _selected = -1;
  double _rowHeight = 48;
  double _headingHeight = 36;
  bool _ready = false;

  _PaletteRoute get _route => widget.route;

  @override
  void initState() {
    super.initState();
    _query.addListener(_onQuery);
  }

  String _lastQuery = '';

  void _onQuery() {
    // Also called when only the cursor moved.
    if (_query.text == _lastQuery) return;
    _lastQuery = _query.text;
    setState(_search);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final scaler = MediaQuery.textScalerOf(context);
    _rowHeight = math.max(48, scaler.scale(16) * 1.4 + 20);
    _headingHeight = scaler.scale(13) * 1.4 + 18;
    final screen =
        MediaQuery.sizeOf(context).height -
        MediaQuery.viewInsetsOf(context).bottom;
    _limit = (screen * 0.86 - 150).clamp(_rowHeight, 380);
    _search();
  }

  @override
  void dispose() {
    _query.dispose();
    _scroll.dispose();
    _highlight.dispose();
    _height.dispose();
    _slide.dispose();
    super.dispose();
  }

  void _search() {
    final all = _path.isEmpty ? _route.commands : _path.last.children;
    final query = _query.text.trim();
    final found = <(int, Command, List<int>)>[];
    for (final command in all) {
      final title = _match(query, command.title);
      final keyword = command.keywords
          .map((word) => _match(query, word)?.$1)
          .nonNulls
          .fold<int?>(null, (a, b) => a == null ? b : math.max(a, b));
      if (title == null && keyword == null) continue;
      found.add((
        math.max(title?.$1 ?? 0, (keyword ?? 0) ~/ 2),
        command,
        title?.$2 ?? const [],
      ));
    }
    if (query.isNotEmpty) {
      // Keeps the original order among equals; List.sort doesn't promise to.
      final order = {for (final (i, item) in found.indexed) item.$2: i};
      found.sort((a, b) {
        final byScore = b.$1.compareTo(a.$1);
        return byScore != 0 ? byScore : order[a.$2]! - order[b.$2]!;
      });
    }
    var top = 0.0;
    String? group;
    _rows = [];
    for (final (_, command, hits) in found) {
      if (query.isEmpty && command.group != null && command.group != group) {
        group = command.group;
        _rows.add((command: null, heading: group, hits: const [], top: top));
        top += _headingHeight;
      }
      _rows.add((command: command, heading: null, hits: hits, top: top));
      top += _rowHeight;
    }
    // An empty list still has one line, saying so.
    _extent = _rows.isEmpty ? _rowHeight : top;
    _selected = _rows.indexWhere((row) => row.command != null);

    final animate = _route.animate && _ready;
    _ready = true;
    _height.springTo(
      math.min(_extent, _limit),
      _route.theme.snappy,
      animate: animate,
    );
    if (_selected >= 0) _highlight.value = _rows[_selected].top;
    if (_scroll.hasClients) _scroll.jumpTo(0);
  }

  void _highlightRow(int index, {bool scroll = true}) {
    if (index == _selected) return;
    setState(() => _selected = index);
    final top = _rows[index].top;
    _highlight.springTo(top, _route.theme.snappy, animate: _route.animate);
    if (!scroll || !_scroll.hasClients) return;
    final visible = _scroll.offset;
    final view = _scroll.position.viewportDimension;
    final heading = index > 0 && _rows[index - 1].command == null;
    final start = heading ? _rows[index - 1].top : top;
    if (start < visible) {
      _scroll.jumpTo(start);
    } else if (top + _rowHeight > visible + view) {
      _scroll.jumpTo(
        math.min(top + _rowHeight - view, math.max(0, _extent - view)),
      );
    }
  }

  void _step(int direction) {
    if (_selected < 0) return;
    var next = _selected;
    do {
      next = (next + direction) % _rows.length;
    } while (_rows[next].command == null);
    _highlightRow(next);
  }

  void _run(Command command) {
    if (!_route.isCurrent) return;
    if (_route.theme.haptics) HapticFeedback.selectionClick();
    if (command.children.isEmpty) {
      Navigator.pop(context, command);
      return;
    }
    _open(() => _path.add(command), 1);
  }

  void _back() => _open(_path.removeLast, -1);

  void _open(VoidCallback change, double from) {
    setState(() {
      change();
      _lastQuery = '';
      _query.clear();
      _search();
    });
    _slide
      ..value = _route.animate ? from : 0
      ..springTo(0, _route.theme.snappy, animate: _route.animate);
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is KeyUpEvent) return KeyEventResult.ignored;
    // Enter arrives through the text field, like on a phone keyboard.
    switch (event.logicalKey) {
      case LogicalKeyboardKey.arrowDown:
        _step(1);
      case LogicalKeyboardKey.arrowUp:
        _step(-1);
      case LogicalKeyboardKey.escape when _path.isNotEmpty:
        _back();
      case LogicalKeyboardKey.escape:
        if (_route.isCurrent) Navigator.pop(context);
      case LogicalKeyboardKey.backspace
          when _path.isNotEmpty && _query.text.isEmpty:
        _back();
      default:
        return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  Widget _buildField(TextStyle style) {
    final theme = _route.theme;
    return Row(
      children: [
        if (_path.isEmpty)
          Padding(
            padding: const EdgeInsetsDirectional.only(start: 20, end: 12),
            child: Icon(Icons.search, size: 22, color: theme.muted),
          )
        else
          Padding(
            padding: const EdgeInsetsDirectional.only(start: 8),
            child: IconButton(
              onPressed: _back,
              tooltip: MaterialLocalizations.of(context).backButtonTooltip,
              icon: Icon(Icons.arrow_back, size: 22, color: theme.onSurface),
            ),
          ),
        Expanded(
          child: TextField(
            controller: _query,
            autofocus: true,
            style: style.copyWith(fontSize: 17),
            cursorColor: theme.onSurface,
            textInputAction: TextInputAction.go,
            // Keeps the keyboard up when Enter opens a nested list.
            onEditingComplete: () {},
            onSubmitted: (_) {
              if (_selected >= 0) _run(_rows[_selected].command!);
            },
            decoration: InputDecoration(
              hintText: _path.isEmpty ? _route.hint : _path.last.title,
              hintStyle: style.copyWith(fontSize: 17, color: theme.muted),
              border: InputBorder.none,
              contentPadding: const EdgeInsetsDirectional.only(
                top: 18,
                bottom: 18,
                end: 20,
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildTitle(Command command, List<int> hits, TextStyle style) {
    final quiet = hits.isEmpty
        ? style
        : style.copyWith(color: _route.theme.muted);
    final strong = style.copyWith(fontWeight: FontWeight.w600);
    final text = command.title;
    final spans = <TextSpan>[];
    for (var i = 0; i < text.length;) {
      final hit = hits.contains(i);
      var end = i + 1;
      while (end < text.length && hits.contains(end) == hit) {
        end++;
      }
      spans.add(
        TextSpan(text: text.substring(i, end), style: hit ? strong : quiet),
      );
      i = end;
    }
    return Text.rich(
      TextSpan(children: spans),
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
    );
  }

  Widget _buildRow(int index, TextStyle style) {
    final theme = _route.theme;
    final (:command, :heading, :hits, :top) = _rows[index];
    if (command == null) {
      return Positioned(
        key: ValueKey('heading $heading'),
        top: top,
        left: 20,
        right: 20,
        height: _headingHeight,
        child: Align(
          alignment: AlignmentDirectional.bottomStart,
          child: Padding(
            padding: const EdgeInsets.only(bottom: 6),
            child: Semantics(
              header: true,
              child: Text(
                heading!,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: style.copyWith(fontSize: 13, color: theme.muted),
              ),
            ),
          ),
        ),
      );
    }
    return Positioned(
      key: ObjectKey(command),
      top: top,
      left: 0,
      right: 0,
      height: _rowHeight,
      child: Semantics(
        container: true,
        button: true,
        selected: index == _selected,
        child: MouseRegion(
          cursor: SystemMouseCursors.click,
          // Only real movement counts, not the list moving under the mouse.
          onHover: (_) => _highlightRow(index, scroll: false),
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTapDown: (_) => _highlightRow(index, scroll: false),
            onTap: () => _run(command),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: Row(
                spacing: 12,
                children: [
                  if (command.icon != null)
                    Icon(command.icon, size: 20, color: theme.onSurface),
                  Expanded(child: _buildTitle(command, hits, style)),
                  if (command.shortcut != null)
                    ExcludeSemantics(
                      child: Text(
                        command.shortcut!,
                        style: style.copyWith(color: theme.muted, fontSize: 14),
                      ),
                    ),
                  if (command.children.isNotEmpty)
                    Icon(Icons.chevron_right, size: 20, color: theme.muted),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildList(TextStyle style) {
    final theme = _route.theme;
    if (_rows.isEmpty) {
      return Semantics(
        liveRegion: true,
        child: Center(
          child: Text(
            _route.emptyLabel,
            style: style.copyWith(color: theme.muted),
          ),
        ),
      );
    }
    return SingleChildScrollView(
      controller: _scroll,
      child: SizedBox(
        height: _extent,
        // Only rows near the visible part are built, so a long list stays
        // fast to open and to filter.
        child: ListenableBuilder(
          listenable: _scroll,
          builder: (context, _) => Stack(
            children: [
              AnimatedBuilder(
                animation: _highlight,
                builder: (context, child) => Positioned(
                  top: _highlight.value,
                  left: 8,
                  right: 8,
                  height: _rowHeight,
                  child: child!,
                ),
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    color: theme.onSurface.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(theme.radiusMedium - 4),
                  ),
                ),
              ),
              for (var i = 0; i < _rows.length; i++)
                if (_isNear(_rows[i].top)) _buildRow(i, style),
            ],
          ),
        ),
      ),
    );
  }

  /// Whether a row at [top] is within a screenful of the visible part.
  bool _isNear(double top) {
    final offset = _scroll.hasClients ? _scroll.offset : 0.0;
    return top + _rowHeight >= offset - _limit && top <= offset + _limit * 2;
  }

  @override
  Widget build(BuildContext context) {
    final theme = _route.theme;
    final style = DefaultTextStyle.of(
      context,
    ).style.copyWith(color: theme.onSurface, fontSize: 16, height: 1.4);
    final radius = BorderRadius.circular(theme.radiusLarge - 4);
    final panel = Container(
      decoration: BoxDecoration(
        borderRadius: radius,
        boxShadow: [
          BoxShadow(
            color: theme.shadow,
            blurRadius: 48,
            offset: const Offset(0, 20),
          ),
        ],
      ),
      child: Material(
        color: theme.surface,
        borderRadius: radius,
        clipBehavior: Clip.antiAlias,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _buildField(style),
            Divider(
              height: 1,
              thickness: 1,
              color: theme.onSurface.withValues(alpha: 0.1),
            ),
            AnimatedBuilder(
              animation: Listenable.merge([_height, _slide]),
              builder: (context, child) => Container(
                height: math.max(0, _height.value) + 16,
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Transform.translate(
                  offset: Offset(_slide.value * 40, 0),
                  child: Opacity(
                    opacity: (1 - _slide.value.abs()).clamp(0.0, 1.0),
                    child: child,
                  ),
                ),
              ),
              child: _buildList(style),
            ),
          ],
        ),
      ),
    );
    return Semantics(
      scopesRoute: true,
      namesRoute: true,
      explicitChildNodes: true,
      label: _route.hint,
      child: AnimatedBuilder(
        animation: widget.animation,
        child: Focus(canRequestFocus: false, onKeyEvent: _onKey, child: panel),
        builder: (context, child) {
          final t = widget.animation.value;
          final shown = t.clamp(0.0, 1.0);
          return Stack(
            children: [
              Positioned.fill(
                child: IgnorePointer(
                  child: ColoredBox(
                    color: theme.scrim.withValues(alpha: theme.scrim.a * shown),
                  ),
                ),
              ),
              SafeArea(
                child: Align(
                  alignment: const Alignment(0, -0.8),
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: ConstrainedBox(
                      constraints: BoxConstraints(maxWidth: _route.maxWidth),
                      child: Opacity(
                        opacity: shown,
                        child: Transform.scale(
                          scale: 0.95 + 0.05 * t,
                          alignment: Alignment.topCenter,
                          child: child,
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
