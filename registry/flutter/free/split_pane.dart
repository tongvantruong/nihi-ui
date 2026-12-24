// ---nihi
// title: Split Pane
// description: Two panes with a handle between them that you drag to share the space. Let go and it springs to the nearest stop, keeping the speed of your flick.
// category: navigation
// tags: split, pane, divider, resize, reading, passage, questions, master detail, drag handle
// use: A reading passage above its questions, a map above a list, or a document beside its notes.
// avoid: One pane is only sometimes needed. Use a bottom sheet instead.
// keys: Arrow keys = Move the handle to the previous or next stop
// a11y: The handle is a slider with the share of the first pane as its value, and screen readers can move it up and down.
// motion: The handle follows the finger, then springs to the nearest stop, or the next one in the direction of a flick.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// [first] and [second] with a draggable handle between them.
///
/// ```dart
/// SplitPane(
///   first: PassageView(passage),
///   second: QuestionList(questions),
/// )
/// ```
class SplitPane extends StatefulWidget {
  /// Creates a split pane.
  const SplitPane({
    super.key,
    required this.first,
    required this.second,
    this.axis = Axis.vertical,
    this.stops = const [0.25, 0.5, 0.75],
    this.initial = 0.5,
    this.onChanged,
    this.semanticLabel = 'Resize panes',
  });

  /// The top pane, or the start pane when [axis] is horizontal.
  final Widget first;

  /// The other pane.
  final Widget second;

  /// [Axis.vertical] stacks the panes; [Axis.horizontal] puts them side by
  /// side, for tablets and landscape.
  final Axis axis;

  /// Shares of the space the first pane can settle at, between 0 and 1.
  final List<double> stops;

  /// The first pane's share at the start.
  final double initial;

  /// Called with the first pane's share when the handle settles.
  final ValueChanged<double>? onChanged;

  /// What screen readers call the handle.
  final String semanticLabel;

  @override
  State<SplitPane> createState() => _SplitPaneState();
}

class _SplitPaneState extends State<SplitPane>
    with SingleTickerProviderStateMixin {
  late final AnimationController _share = AnimationController.unbounded(
    vsync: this,
    value: widget.initial,
  );
  bool _dragging = false;
  double _extent = 1;

  List<double> get _stops => [...widget.stops]..sort();

  @override
  void dispose() {
    _share.dispose();
    super.dispose();
  }

  void _settle(double target, {double velocity = 0}) {
    final theme = NiHiTheme.of(context);
    _share.springTo(
      target,
      theme.smooth,
      velocity: velocity,
      animate: !MediaQuery.disableAnimationsOf(context),
    );
    widget.onChanged?.call(target);
  }

  void _release(double velocity) {
    setState(() => _dragging = false);
    final perSecond = velocity / _extent;
    final now = _share.value;
    final stops = _stops;
    double target;
    // A flick goes on to the next stop in its direction.
    if (perSecond.abs() > 0.6) {
      target = perSecond > 0
          ? stops.firstWhere((s) => s > now + 0.02, orElse: () => stops.last)
          : stops.lastWhere((s) => s < now - 0.02, orElse: () => stops.first);
    } else {
      target = stops.reduce(
        (a, b) => (a - now).abs() <= (b - now).abs() ? a : b,
      );
    }
    _settle(target, velocity: perSecond);
  }

  void _step(int direction) {
    if (theme.haptics) HapticFeedback.selectionClick();
    _settle(_neighbor(direction));
  }

  /// The stop before (-1) or after (1) the handle.
  double _neighbor(int direction) {
    final stops = _stops;
    final now = _share.value;
    final i = stops.indexWhere((s) => (s - now).abs() < 0.01);
    final target = i >= 0
        ? stops[(i + direction).clamp(0, stops.length - 1)]
        : (direction > 0
              ? stops.firstWhere((s) => s > now, orElse: () => stops.last)
              : stops.lastWhere((s) => s < now, orElse: () => stops.first));
    return target;
  }

  NiHiTheme get theme => NiHiTheme.of(context);

  @override
  Widget build(BuildContext context) {
    final vertical = widget.axis == Axis.vertical;
    // 44 points to touch; the grip inside is thin.
    const handle = 44.0;
    return LayoutBuilder(
      builder: (context, box) {
        _extent = ((vertical ? box.maxHeight : box.maxWidth) - handle).clamp(
          1,
          double.infinity,
        );
        return AnimatedBuilder(
          animation: _share,
          builder: (context, _) {
            final stops = _stops;
            final share = _share.value.clamp(
              stops.first - 0.05,
              stops.last + 0.05,
            );
            final firstSize = _extent * share;
            final bar = _Handle(
              vertical: vertical,
              size: handle,
              active: _dragging,
              theme: theme,
            );
            final percent = '${(share * 100).round()}%';
            final grip = Semantics(
              slider: true,
              label: widget.semanticLabel,
              value: percent,
              increasedValue: '${(_neighbor(1) * 100).round()}%',
              decreasedValue: '${(_neighbor(-1) * 100).round()}%',
              onIncrease: () => _step(1),
              onDecrease: () => _step(-1),
              child: Focus(
                onKeyEvent: (node, event) {
                  if (event is! KeyDownEvent) return KeyEventResult.ignored;
                  final key = event.logicalKey;
                  final back = vertical
                      ? LogicalKeyboardKey.arrowUp
                      : LogicalKeyboardKey.arrowLeft;
                  final next = vertical
                      ? LogicalKeyboardKey.arrowDown
                      : LogicalKeyboardKey.arrowRight;
                  if (key == back) _step(-1);
                  if (key == next) _step(1);
                  return key == back || key == next
                      ? KeyEventResult.handled
                      : KeyEventResult.ignored;
                },
                child: MouseRegion(
                  cursor: vertical
                      ? SystemMouseCursors.resizeRow
                      : SystemMouseCursors.resizeColumn,
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    excludeFromSemantics: true,
                    onVerticalDragStart: vertical ? (_) => _start() : null,
                    onVerticalDragUpdate: vertical
                        ? (d) => _move(d.delta.dy)
                        : null,
                    onVerticalDragEnd: vertical
                        ? (d) => _release(d.velocity.pixelsPerSecond.dy)
                        : null,
                    onHorizontalDragStart: vertical ? null : (_) => _start(),
                    onHorizontalDragUpdate: vertical
                        ? null
                        : (d) => _move(d.delta.dx),
                    onHorizontalDragEnd: vertical
                        ? null
                        : (d) => _release(d.velocity.pixelsPerSecond.dx),
                    child: bar,
                  ),
                ),
              ),
            );
            final children = [
              SizedBox(
                height: vertical ? firstSize : null,
                width: vertical ? null : firstSize,
                child: ClipRect(child: widget.first),
              ),
              grip,
              Expanded(child: ClipRect(child: widget.second)),
            ];
            return vertical
                ? Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: children,
                  )
                : Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: children,
                  );
          },
        );
      },
    );
  }

  void _start() {
    _share.stop();
    setState(() => _dragging = true);
  }

  void _move(double delta) {
    final stops = _stops;
    // Past the first and last stops the handle drags with resistance.
    var next = _share.value + delta / _extent;
    if (next < stops.first) next = stops.first - (stops.first - next) * 0.3;
    if (next > stops.last) next = stops.last + (next - stops.last) * 0.3;
    _share.value = next;
  }
}

class _Handle extends StatelessWidget {
  const _Handle({
    required this.vertical,
    required this.size,
    required this.active,
    required this.theme,
  });

  final bool vertical;
  final double size;
  final bool active;
  final NiHiTheme theme;

  @override
  Widget build(BuildContext context) {
    final grip = AnimatedContainer(
      duration: const Duration(milliseconds: 160),
      width: vertical ? (active ? 56 : 40) : 5,
      height: vertical ? 5 : (active ? 56 : 40),
      decoration: BoxDecoration(
        color: active ? theme.onSurface : theme.track,
        borderRadius: BorderRadius.circular(3),
      ),
    );
    return Container(
      height: vertical ? size : null,
      width: vertical ? null : size,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: theme.onSurface.withValues(alpha: 0.04),
        border: vertical
            ? Border.symmetric(horizontal: BorderSide(color: theme.line))
            : Border.symmetric(vertical: BorderSide(color: theme.line)),
      ),
      child: grip,
    );
  }
}
