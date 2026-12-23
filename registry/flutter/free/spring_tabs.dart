// ---nihi
// title: Spring Tabs
// description: A segmented tab bar whose indicator stretches toward the new tab, then snaps its tail in behind it.
// category: navigation
// tags: tabs, segmented control, indicator, navigation, filter, spring
// use: Switching between two to five views of the same content.
// avoid: Moving between main areas of the app. Use Spring Nav Bar.
// keys: Arrow Left or Right = Moves between tabs
// a11y: Announced as one group of buttons with the selected one marked.
// motion: The front of the indicator leaves first and its tail follows.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// A row of equal-width tabs with a stretching indicator.
///
/// It is controlled: update [index] when [onChanged] is called. When focused,
/// the arrow keys, Home and End change the tab.
///
/// ```dart
/// SpringTabs(
///   tabs: const ['Day', 'Week', 'Month'],
///   index: range,
///   semanticLabel: 'Range',
///   onChanged: (index) => setState(() => range = index),
/// )
/// ```
class SpringTabs extends StatefulWidget {
  /// Creates a tab bar. It fills the available width.
  const SpringTabs({
    super.key,
    required this.tabs,
    required this.index,
    required this.onChanged,
    this.semanticLabel,
    this.focusNode,
  }) : assert(tabs.length > 0),
       assert(index >= 0 && index < tabs.length);

  /// Tab labels. Keep them short: long ones are cut off.
  final List<String> tabs;

  /// The selected tab.
  final int index;

  /// Called with the requested tab.
  final ValueChanged<int> onChanged;

  /// What the tabs switch between, read by screen readers.
  final String? semanticLabel;

  /// Optional focus node for keyboard control.
  final FocusNode? focusNode;

  @override
  State<SpringTabs> createState() => _SpringTabsState();
}

class _SpringTabsState extends State<SpringTabs> with TickerProviderStateMixin {
  /// The indicator's two edges, measured in tabs. They move on different
  /// springs, which is what stretches it.
  late final AnimationController _start = AnimationController.unbounded(
    vsync: this,
    value: widget.index.toDouble(),
  );
  late final AnimationController _end = AnimationController.unbounded(
    vsync: this,
    value: widget.index + 1,
  );
  late final Listenable _edges = Listenable.merge([_start, _end]);
  bool _focused = false;

  @override
  void didUpdateWidget(SpringTabs oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.index == widget.index) return;
    final theme = NiHiTheme.of(context);
    final animate = !MediaQuery.disableAnimationsOf(context);
    final forward = widget.index > oldWidget.index;
    _start.springTo(
      widget.index.toDouble(),
      forward ? theme.smooth : theme.snappy,
      animate: animate,
    );
    _end.springTo(
      widget.index + 1,
      forward ? theme.snappy : theme.smooth,
      animate: animate,
    );
  }

  @override
  void dispose() {
    _start.dispose();
    _end.dispose();
    super.dispose();
  }

  void _select(int index) {
    if (index == widget.index || index < 0 || index >= widget.tabs.length) {
      return;
    }
    if (NiHiTheme.of(context).haptics) HapticFeedback.selectionClick();
    widget.onChanged(index);
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is KeyUpEvent) return KeyEventResult.ignored;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final target = switch (event.logicalKey) {
      LogicalKeyboardKey.arrowRight => widget.index + (rtl ? -1 : 1),
      LogicalKeyboardKey.arrowLeft => widget.index + (rtl ? 1 : -1),
      LogicalKeyboardKey.home => 0,
      LogicalKeyboardKey.end => widget.tabs.length - 1,
      _ => null,
    };
    if (target == null) return KeyEventResult.ignored;
    _select(target);
    return KeyEventResult.handled;
  }

  /// How much of tab [i] the indicator covers, from 0 to 1.
  double _coverage(int i) {
    final left = _start.value.clamp(i.toDouble(), i + 1.0);
    final right = _end.value.clamp(i.toDouble(), i + 1.0);
    return (right - left).clamp(0.0, 1.0);
  }

  Widget _buildTab(int i, NiHiTheme theme) => Semantics(
    button: true,
    selected: i == widget.index,
    inMutuallyExclusiveGroup: true,
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => _select(i),
      child: Container(
        constraints: const BoxConstraints(minHeight: 48),
        alignment: Alignment.center,
        padding: const EdgeInsets.symmetric(horizontal: 8),
        child: AnimatedBuilder(
          animation: _edges,
          builder: (context, _) => Text(
            widget.tabs[i],
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: Color.lerp(theme.muted, theme.onAccent, _coverage(i)),
              fontWeight: FontWeight.w500,
            ),
          ),
        ),
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Semantics(
      container: true,
      explicitChildNodes: true,
      label: widget.semanticLabel,
      child: Focus(
        focusNode: widget.focusNode,
        onKeyEvent: _onKey,
        onFocusChange: (focused) => setState(() => _focused = focused),
        child: MouseRegion(
          cursor: SystemMouseCursors.click,
          child: CustomPaint(
            painter: _TabsPainter(
              start: _start,
              end: _end,
              repaint: _edges,
              count: widget.tabs.length,
              track: theme.track.withValues(alpha: 0.18),
              indicator: theme.accent,
              focusRing:
                  _focused &&
                      FocusManager.instance.highlightMode ==
                          FocusHighlightMode.traditional
                  ? theme.onSurface
                  : null,
              rtl: Directionality.of(context) == TextDirection.rtl,
            ),
            child: Row(
              children: [
                for (var i = 0; i < widget.tabs.length; i++)
                  Expanded(child: _buildTab(i, theme)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _TabsPainter extends CustomPainter {
  _TabsPainter({
    required this.start,
    required this.end,
    required Listenable repaint,
    required this.count,
    required this.track,
    required this.indicator,
    required this.focusRing,
    required this.rtl,
  }) : super(repaint: repaint);

  final Animation<double> start;
  final Animation<double> end;
  final int count;
  final Color track;
  final Color indicator;
  final Color? focusRing;
  final bool rtl;

  @override
  void paint(Canvas canvas, Size size) {
    if (rtl) {
      canvas.translate(size.width, 0);
      canvas.scale(-1, 1);
    }
    final bounds = Offset.zero & size;
    final shape = RRect.fromRectAndRadius(
      bounds,
      Radius.circular(size.height / 2),
    );
    canvas.drawRRect(shape, Paint()..color = track);

    // Overshoot past the outer tabs is squashed against the wall.
    final tab = size.width / count;
    final shortest = math.min(tab, size.height);
    final left = (start.value * tab).clamp(0.0, size.width - shortest);
    final right = (end.value * tab).clamp(left + shortest, size.width);
    const inset = 4.0;
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTRB(left + inset, inset, right - inset, size.height - inset),
        Radius.circular(size.height / 2 - inset),
      ),
      Paint()..color = indicator,
    );
    if (focusRing != null) {
      canvas.drawRRect(
        shape.inflate(3),
        Paint()
          ..color = focusRing!
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2,
      );
    }
  }

  @override
  bool shouldRepaint(_TabsPainter old) =>
      old.count != count ||
      old.track != track ||
      old.indicator != indicator ||
      old.focusRing != focusRing ||
      old.rtl != rtl;
}
