// ---nihi
// title: Swipe Action Tile
// description: A list row that slides aside to reveal actions, or runs the first one with a long swipe.
// category: lists
// tags: swipe, list, delete, archive, dismissible, mail, slidable
// use: Quick actions on rows, such as archiving mail.
// avoid: Swiping is the only way to reach the action. Repeat it in a menu or detail screen.
// a11y: Every action is also offered as a custom action, so nobody has to swipe.
// motion: Buttons grow with the swipe, and the row springs back with the speed of the finger.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// One button behind a [SwipeActionTile].
@immutable
class SwipeAction {
  /// Creates an action.
  const SwipeAction({
    required this.label,
    required this.icon,
    required this.onSelected,
    this.color,
  });

  /// One word.
  final String label;

  /// Drawn above the label.
  final IconData icon;

  /// Called when tapped, or by a long swipe if it is the first action.
  final VoidCallback onSelected;

  /// Background. Defaults to [NiHiTheme.accent].
  final Color? color;
}

/// A row with actions behind its trailing edge.
///
/// ```dart
/// SwipeActionTile(
///   actions: [
///     SwipeAction(label: 'Archive', icon: Icons.archive, onSelected: archive),
///     SwipeAction(label: 'Pin', icon: Icons.push_pin, onSelected: pin),
///   ],
///   child: const MailRow(),
/// )
/// ```
class SwipeActionTile extends StatefulWidget {
  /// Creates a swipeable row.
  const SwipeActionTile({
    super.key,
    required this.actions,
    required this.child,
  });

  /// The actions. The first one sits at the edge and runs on a long swipe.
  final List<SwipeAction> actions;

  /// The row.
  final Widget child;

  @override
  State<SwipeActionTile> createState() => _SwipeActionTileState();
}

class _SwipeActionTileState extends State<SwipeActionTile>
    with SingleTickerProviderStateMixin {
  static const double _button = 80;
  late final AnimationController _shift = AnimationController.unbounded(
    vsync: this,
  );
  double _width = 1;
  bool _armed = false;

  double get _open => _button * widget.actions.length;

  @override
  void dispose() {
    _shift.dispose();
    super.dispose();
  }

  void _springTo(double target, [double velocity = 0]) => _shift.springTo(
    target,
    NiHiTheme.of(context).smooth,
    velocity: velocity,
    animate: !MediaQuery.disableAnimationsOf(context),
  );

  double _along(double dx) =>
      Directionality.of(context) == TextDirection.rtl ? dx : -dx;

  void _update(DragUpdateDetails details) {
    _shift.value = (_shift.value + _along(details.delta.dx)).clamp(0, _width);
    final armed = _shift.value > _width * 0.62;
    if (armed != _armed) {
      setState(() => _armed = armed);
      if (NiHiTheme.of(context).haptics) HapticFeedback.mediumImpact();
    }
  }

  void _end(double velocity) {
    if (_armed) {
      _run(widget.actions.first);
    } else {
      final open = velocity.abs() > 300
          ? velocity > 0
          : _shift.value > _open / 2;
      _springTo(open ? _open : 0, velocity);
    }
  }

  void _run(SwipeAction action) {
    setState(() => _armed = false);
    _springTo(0);
    action.onSelected();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return LayoutBuilder(
      builder: (context, constraints) {
        _width = constraints.maxWidth;
        return ClipRect(
          child: Stack(
            children: [
              Positioned.fill(
                child: AnimatedBuilder(
                  animation: _shift,
                  builder: (context, _) =>
                      _shift.value <= 0 ? const SizedBox() : _buttons(theme),
                ),
              ),
              AnimatedBuilder(
                animation: _shift,
                builder: (context, child) => Transform.translate(
                  offset: Offset(_along(_shift.value), 0),
                  child: child,
                ),
                child: Semantics(
                  customSemanticsActions: {
                    for (final action in widget.actions)
                      CustomSemanticsAction(label: action.label):
                          action.onSelected,
                  },
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    excludeFromSemantics: true,
                    onHorizontalDragUpdate: _update,
                    onHorizontalDragEnd: (d) =>
                        _end(_along(d.velocity.pixelsPerSecond.dx)),
                    onHorizontalDragCancel: () => _end(0),
                    child: Material(
                      color: Theme.of(context).scaffoldBackgroundColor,
                      child: widget.child,
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buttons(NiHiTheme theme) => Align(
    alignment: AlignmentDirectional.centerEnd,
    child: SizedBox(
      width: _shift.value,
      child: Row(
        children: [
          for (final (i, action) in widget.actions.indexed.toList().reversed)
            // Past the point of no return the first action takes all the room.
            if (!_armed || i == 0)
              Expanded(
                child: Semantics(
                  button: true,
                  label: action.label,
                  onTap: () => _run(action),
                  excludeSemantics: true,
                  child: GestureDetector(
                    onTap: () => _run(action),
                    child: Container(
                      color: action.color ?? theme.accent,
                      alignment: Alignment.center,
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              action.icon,
                              color: action.color == null
                                  ? theme.onAccent
                                  : theme.surface,
                            ),
                            Text(
                              action.label,
                              style: TextStyle(
                                color: action.color == null
                                    ? theme.onAccent
                                    : theme.surface,
                                fontSize: 13,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
        ],
      ),
    ),
  );
}
