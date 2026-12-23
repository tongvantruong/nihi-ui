// ---nihi
// title: Count Badge
// description: A small counter on the corner of an icon that pops whenever its number grows.
// category: display
// tags: badge, notification, count, unread, dot, cart
// use: Unread messages, items in a cart or other things to look at.
// avoid: The number is always there and nobody needs to act on it.
// a11y: The number is read together with the icon it belongs to.
// motion: Pops when the number goes up, and shrinks away at zero.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// Puts a counter on the corner of [child].
///
/// ```dart
/// CountBadge(
///   count: unread,
///   child: const Icon(Icons.notifications_outlined),
/// )
/// ```
class CountBadge extends StatefulWidget {
  /// Creates a badge.
  const CountBadge({
    super.key,
    required this.count,
    required this.child,
    this.max = 99,
    this.dot = false,
  });

  /// The number. Zero hides the badge.
  final int count;

  /// What the badge sits on.
  final Widget child;

  /// Larger numbers are shown as "99+".
  final int max;

  /// Shows a dot without the number.
  final bool dot;

  @override
  State<CountBadge> createState() => _CountBadgeState();
}

class _CountBadgeState extends State<CountBadge> {
  late int _shown = widget.count;
  int _pops = 0;

  @override
  void didUpdateWidget(CountBadge oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.count > oldWidget.count) _pops++;
    // Keeps the last number while the badge shrinks away.
    if (widget.count > 0) _shown = widget.count;
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final text = _shown > widget.max ? '${widget.max}+' : '$_shown';
    return MergeSemantics(
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          widget.child,
          PositionedDirectional(
            top: widget.dot ? 0 : -7,
            end: widget.dot ? 0 : -9,
            child: Semantics(
              label: widget.count > 0 ? '$text new' : null,
              child: ExcludeSemantics(
                child: SpringBuilder(
                  key: ValueKey(_pops),
                  from: _pops == 0 ? null : 1.5,
                  value: widget.count > 0 ? 1 : 0,
                  spring: theme.bouncy,
                  builder: (context, t, child) =>
                      Transform.scale(scale: t < 0 ? 0 : t, child: child),
                  child: Container(
                    height: widget.dot ? 11 : 21,
                    constraints: BoxConstraints(minWidth: widget.dot ? 11 : 21),
                    padding: EdgeInsets.symmetric(
                      horizontal: widget.dot ? 0 : 5,
                    ),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: theme.danger,
                      borderRadius: BorderRadius.circular(11),
                    ),
                    child: widget.dot
                        ? null
                        : Text(
                            text,
                            textScaler: TextScaler.noScaling,
                            style: TextStyle(
                              color: theme.surface,
                              fontSize: 12.5,
                              height: 1.1,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
