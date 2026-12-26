// ---nihi
// title: Arrow Key Group
// description: Wrap a row, list or grid of buttons so arrow keys move between them, Home and End jump to the ends, and typing a letter jumps to the item that starts with it.
// category: foundation
// tags: keyboard, focus, arrow keys, roving focus, type ahead, accessibility, menu, list
// use: Inside menus, option groups, tab bars, lists and grids made of focusable items.
// avoid: The items are text fields. Arrow keys belong to the cursor there.
// keys: Arrow keys = Move to the next item in that direction | Home or End = First or last item | Letters = Jump to the next item starting with them
// a11y: Only one item of the group is in the Tab order, the focused one, so Tab leaves the group in one step. Right and left swap in right-to-left languages.
// motion: None. Focus moves at once, and a list scrolls to show the focused item.
// ---

import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

/// Lets arrow keys, Home, End and typed letters move focus between the
/// focusable items in [child].
///
/// ```dart
/// ArrowKeyGroup(
///   axis: Axis.vertical,
///   child: Column(children: [for (final item in items) MenuRow(item)]),
/// )
/// ```
class ArrowKeyGroup extends StatefulWidget {
  /// Creates a group.
  const ArrowKeyGroup({
    super.key,
    required this.child,
    this.axis,
    this.loop = true,
    this.selectOnMove = false,
    this.typeAhead = true,
    this.oneTabStop = true,
    this.autofocus = false,
  });

  /// The items, anywhere below.
  final Widget child;

  /// The direction the items run in. Null for a grid, where every arrow
  /// moves to the nearest item that way.
  final Axis? axis;

  /// Whether moving past the last item goes back to the first.
  final bool loop;

  /// Whether moving also activates the item, as in a radio group.
  final bool selectOnMove;

  /// Whether typing letters jumps to the item whose text starts with them.
  final bool typeAhead;

  /// Whether Tab skips the items that aren't focused, so the group is one
  /// stop in the Tab order.
  final bool oneTabStop;

  /// Whether the first item takes focus when the group appears, as a menu
  /// does when it opens.
  final bool autofocus;

  @override
  State<ArrowKeyGroup> createState() => _ArrowKeyGroupState();
}

class _ArrowKeyGroupState extends State<ArrowKeyGroup> {
  late final FocusNode _group;
  String _typed = '';
  Timer? _typing;

  /// The item that keeps the group's place in the Tab order.
  FocusNode? _stop;

  @override
  void initState() {
    super.initState();
    _group = FocusNode(
      debugLabel: 'ArrowKeyGroup',
      skipTraversal: true,
      canRequestFocus: false,
    )..addListener(_focusChanged);
    if (widget.autofocus) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted || _group.hasFocus) return;
        final first = _items().firstOrNull;
        if (first != null) _go(first, scroll: false);
      });
    }
  }

  @override
  void dispose() {
    _typing?.cancel();
    _group
      ..removeListener(_focusChanged)
      ..dispose();
    super.dispose();
  }

  /// Focusable items, top to bottom and then in reading direction.
  List<FocusNode> _items() {
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final items = [
      for (final node in _group.descendants)
        if (node.canRequestFocus &&
            node.context != null &&
            node.context!.findRenderObject() is RenderBox &&
            (node.context!.findRenderObject()! as RenderBox).hasSize &&
            !_holdsAnother(node))
          node,
    ];
    items.sort((a, b) {
      final ra = a.rect, rb = b.rect;
      // Items on one line sort across; otherwise by line.
      final sameLine =
          (ra.center.dy - rb.center.dy).abs() <
          math.min(ra.height, rb.height) / 2;
      if (!sameLine) return ra.top.compareTo(rb.top);
      return rtl ? rb.left.compareTo(ra.left) : ra.left.compareTo(rb.left);
    });
    return items;
  }

  /// An item's focus node often sits inside another focusable widget's node
  /// (an action detector inside a semantics wrapper); keep the innermost.
  bool _holdsAnother(FocusNode node) =>
      node.descendants.any((d) => d.canRequestFocus && d.context != null);

  // Changing the Tab order while focus is being applied upsets the focus
  // manager, so it waits for the current change to finish.
  void _focusChanged() => scheduleMicrotask(_updateStop);

  void _updateStop() {
    if (!mounted || !widget.oneTabStop) return;
    final items = _items();
    final current = items.where((n) => n.hasFocus).firstOrNull;
    if (current != null) _stop = current;
    _stop ??= items.firstOrNull;
    for (final node in items) {
      node.skipTraversal = node != _stop;
    }
  }

  void _go(FocusNode node, {bool scroll = true}) {
    node.requestFocus();
    final target = node.context;
    if (target == null || !scroll) return;
    unawaited(
      Scrollable.maybeOf(target) == null
          ? Future<void>.value()
          : Scrollable.ensureVisible(
              target,
              alignment: 0.5,
              duration: MediaQuery.disableAnimationsOf(context)
                  ? Duration.zero
                  : const Duration(milliseconds: 200),
              curve: Curves.easeOutCubic,
            ),
    );
    if (widget.selectOnMove) {
      Actions.maybeInvoke(target, const ActivateIntent());
    }
  }

  KeyEventResult _onKey(FocusNode _, KeyEvent event) {
    if (event is KeyUpEvent) return KeyEventResult.ignored;
    final focused = FocusManager.instance.primaryFocus;
    // Text fields keep their own arrows and letters.
    if (focused?.context?.widget is EditableText ||
        focused?.context?.findAncestorWidgetOfExactType<EditableText>() !=
            null) {
      return KeyEventResult.ignored;
    }
    final items = _items();
    if (items.isEmpty) return KeyEventResult.ignored;
    final at = items.indexWhere((n) => n.hasFocus);
    final key = event.logicalKey;
    final rtl = Directionality.of(context) == TextDirection.rtl;

    if (key == LogicalKeyboardKey.home) {
      _go(items.first);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.end) {
      _go(items.last);
      return KeyEventResult.handled;
    }

    var step = 0;
    Offset? toward;
    final axis = widget.axis;
    if (key == LogicalKeyboardKey.arrowDown) {
      axis == Axis.vertical ? step = 1 : toward = const Offset(0, 1);
    } else if (key == LogicalKeyboardKey.arrowUp) {
      axis == Axis.vertical ? step = -1 : toward = const Offset(0, -1);
    } else if (key == LogicalKeyboardKey.arrowRight) {
      axis == Axis.horizontal
          ? step = rtl ? -1 : 1
          : toward = const Offset(1, 0);
    } else if (key == LogicalKeyboardKey.arrowLeft) {
      axis == Axis.horizontal
          ? step = rtl ? 1 : -1
          : toward = const Offset(-1, 0);
    }
    // A list ignores the cross arrows, so they reach a tree or a parent.
    if (toward != null && axis != null) return KeyEventResult.ignored;

    if (step != 0) {
      var next = (at < 0 ? (step > 0 ? -1 : items.length) : at) + step;
      if (next < 0 || next >= items.length) {
        if (!widget.loop) return KeyEventResult.handled;
        next %= items.length;
      }
      _go(items[next]);
      return KeyEventResult.handled;
    }
    if (toward != null) {
      final from = at < 0 ? items.first.rect : items[at].rect;
      final best = _nearest(items, at, from, toward);
      if (best != null) _go(best);
      return KeyEventResult.handled;
    }

    final char = event.character;
    if (widget.typeAhead &&
        char != null &&
        char.trim().isNotEmpty &&
        char.length == 1 &&
        !HardwareKeyboard.instance.isControlPressed &&
        !HardwareKeyboard.instance.isMetaPressed &&
        !HardwareKeyboard.instance.isAltPressed) {
      _typing?.cancel();
      _typing = Timer(const Duration(milliseconds: 700), () => _typed = '');
      _typed += char.toLowerCase();
      // Pressing one letter again cycles through the items with it.
      final repeat =
          _typed.length > 1 && _typed.split('').every((c) => c == _typed[0]);
      final prefix = repeat ? _typed[0] : _typed;
      final start = repeat || _typed.length == 1 ? at + 1 : math.max(at, 0);
      for (var i = 0; i < items.length; i++) {
        final node = items[(start + i) % items.length];
        if (_textOf(node).toLowerCase().startsWith(prefix)) {
          _go(node);
          return KeyEventResult.handled;
        }
      }
    }
    return KeyEventResult.ignored;
  }

  FocusNode? _nearest(List<FocusNode> items, int at, Rect from, Offset toward) {
    FocusNode? best;
    var bestScore = double.infinity;
    for (final (i, node) in items.indexed) {
      if (i == at) continue;
      final delta = node.rect.center - from.center;
      final along = delta.dx * toward.dx + delta.dy * toward.dy;
      if (along <= 1) continue;
      final across = (delta.dx * toward.dy - delta.dy * toward.dx).abs();
      final score = along + across * 2;
      if (score < bestScore) {
        bestScore = score;
        best = node;
      }
    }
    return best;
  }

  /// The first text drawn inside an item, which is what people read.
  String _textOf(FocusNode node) {
    String? found;
    void visit(Element element) {
      if (found != null) return;
      final widget = element.widget;
      if (widget is RichText) {
        final text = widget.text.toPlainText().trim();
        if (text.isNotEmpty) {
          found = text;
          return;
        }
      }
      element.visitChildElements(visit);
    }

    final context = node.context;
    if (context is Element) visit(context);
    if (found != null) return found!;
    // Icon-only items fall back to their label for screen readers.
    final semantics = context?.findAncestorWidgetOfExactType<Semantics>();
    return semantics?.properties.label ?? '';
  }

  @override
  Widget build(BuildContext context) =>
      Focus(focusNode: _group, onKeyEvent: _onKey, child: widget.child);
}
