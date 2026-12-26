// ---nihi
// title: Scroll Tab Bar
// description: Scrollable tabs whose underline stretches like elastic between labels and keeps the open tab in view.
// category: navigation
// tags: tabs, tab bar, scrollable, underline, categories, sections
// use: More tabs than fit on the screen, such as categories.
// avoid: There are two to four short tabs. Use Spring Tabs.
// keys: Arrow Left or Right = Picks the next or previous tab | Home or End = First or last tab | Tab = Moves into and out of the bar | Enter or Space = Picks the focused tab
// motion: The leading edge of the underline arrives before the trailing edge.
// ---

import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// A row of tabs that scrolls sideways.
///
/// ```dart
/// ScrollTabBar(
///   tabs: const ['For you', 'Science', 'Culture', 'Travel'],
///   index: index,
///   onChanged: (value) => setState(() => index = value),
/// )
/// ```
class ScrollTabBar extends StatefulWidget {
  /// Creates a tab bar.
  const ScrollTabBar({
    super.key,
    required this.tabs,
    required this.index,
    required this.onChanged,
  });

  /// The labels.
  final List<String> tabs;

  /// The open tab.
  final int index;

  /// Called with the index of the requested tab.
  final ValueChanged<int> onChanged;

  @override
  State<ScrollTabBar> createState() => _ScrollTabBarState();
}

class _ScrollTabBarState extends State<ScrollTabBar> {
  late List<GlobalKey> _keys = [for (final _ in widget.tabs) GlobalKey()];

  @override
  void didUpdateWidget(ScrollTabBar oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.tabs.length != widget.tabs.length) {
      _keys = [for (final _ in widget.tabs) GlobalKey()];
    }
    if (oldWidget.index == widget.index) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final tab = _keys[widget.index].currentContext;
      if (!mounted || tab == null) return;
      Scrollable.ensureVisible(
        tab,
        alignment: 0.5,
        duration: MediaQuery.disableAnimationsOf(context)
            ? Duration.zero
            : const Duration(milliseconds: 320),
        curve: Curves.easeOutCubic,
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: SpringBuilder(
        value: widget.index.toDouble(),
        spring: theme.snappy,
        builder: (context, lead, row) => SpringBuilder(
          value: widget.index.toDouble(),
          builder: (context, trail, _) => CustomPaint(
            foregroundPainter: _LinePainter(_keys, lead, trail, theme.accent),
            child: row,
          ),
        ),
        child: ArrowKeyGroup(
          axis: Axis.horizontal,
          selectOnMove: true,
          child: Row(
            children: [
              for (final (i, tab) in widget.tabs.indexed)
                Pressable(
                  key: _keys[i],
                  onTap: () => widget.onChanged(i),
                  semanticLabel: tab,
                  selected: i == widget.index,
                  radius: 10,
                  child: Container(
                    constraints: const BoxConstraints(minHeight: 48),
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    alignment: Alignment.center,
                    child: AnimatedDefaultTextStyle(
                      duration: const Duration(milliseconds: 160),
                      style: DefaultTextStyle.of(context).style.merge(
                        TextStyle(
                          color: i == widget.index
                              ? theme.onSurface
                              : theme.muted,
                          fontSize: 16,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      child: Text(tab),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _LinePainter extends CustomPainter {
  const _LinePainter(this.keys, this.lead, this.trail, this.color);

  final List<GlobalKey> keys;
  final double lead;
  final double trail;
  final Color color;

  /// Left and right edge of the label at a fractional tab position.
  (double, double) _edges(double at) {
    (double, double) of(int i) {
      final box = keys[i].currentContext!.findRenderObject()! as RenderBox;
      final left = (box.parentData! as FlexParentData).offset.dx;
      return (left + 14, left + box.size.width - 14);
    }

    final t = at.clamp(0.0, keys.length - 1.0);
    final a = of(t.floor()), b = of(t.ceil());
    final f = t - t.floor();
    return (lerpDouble(a.$1, b.$1, f)!, lerpDouble(a.$2, b.$2, f)!);
  }

  @override
  void paint(Canvas canvas, Size size) {
    if (keys.isEmpty) return;
    final a = _edges(lead), b = _edges(trail);
    canvas.drawRRect(
      RRect.fromLTRBR(
        a.$1 < b.$1 ? a.$1 : b.$1,
        size.height - 4,
        a.$2 > b.$2 ? a.$2 : b.$2,
        size.height - 1,
        const Radius.circular(2),
      ),
      Paint()..color = color,
    );
  }

  @override
  bool shouldRepaint(_LinePainter old) => true;
}
