// ---nihi
// title: FAB Toolbar
// description: A floating action button that stretches sideways into a toolbar of actions, and folds back into a button.
// category: buttons
// tags: fab, floating action button, toolbar, actions, expand, morph, speed dial
// use: Three to five related actions on a photo, map or document that should stay out of the way until needed.
// avoid: One action is enough. Use a plain floating button.
// keys: Enter or Space = Opens or closes | Arrow Left or Right = Moves between actions | Escape = Closes
// a11y: The button reads "Open actions" or "Close actions" with its expanded state. Every action is a button with its label.
// motion: The width springs out with a little overshoot while the plus turns into a cross and the actions pop in one after another. Reduced motion switches at once.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'glass.dart';
import 'pressable.dart';
import '../free/arrow_key_group.dart';

/// One action in a [FabToolbar].
@immutable
class FabAction {
  /// Creates an action.
  const FabAction({
    required this.icon,
    required this.label,
    required this.onPressed,
  });

  /// The icon shown.
  final IconData icon;

  /// Shown under the icon and read by screen readers.
  final String label;

  /// Called when the action is tapped. The toolbar closes afterwards.
  final VoidCallback onPressed;
}

/// A floating button that opens into a row of actions.
///
/// It stretches toward the start from its end edge and fills the width its
/// parent gives it, up to [maxWidth]. Place it where a floating action
/// button would go.
///
/// ```dart
/// FabToolbar(
///   actions: [
///     FabAction(icon: Icons.share_rounded, label: 'Share', onPressed: share),
///     FabAction(icon: Icons.bookmark_rounded, label: 'Save', onPressed: save),
///   ],
/// )
/// ```
class FabToolbar extends StatefulWidget {
  /// Creates a closed toolbar.
  const FabToolbar({
    super.key,
    required this.actions,
    this.icon = Icons.add_rounded,
    this.openLabel = 'Open actions',
    this.closeLabel = 'Close actions',
    this.onOpenChanged,
    this.color,
    this.size = 56,
    this.maxWidth = 360,
  });

  /// The actions, from start to end.
  final List<FabAction> actions;

  /// The button's icon. It turns 45 degrees when open, so a plus becomes a
  /// cross.
  final IconData icon;

  /// Read by screen readers while closed.
  final String openLabel;

  /// Read by screen readers while open.
  final String closeLabel;

  /// Called when the toolbar opens or closes.
  final ValueChanged<bool>? onOpenChanged;

  /// Fill color. Defaults to [NiHiTheme.accent].
  final Color? color;

  /// Height of the toolbar and diameter of the closed button.
  final double size;

  /// Widest the toolbar gets when the parent allows more.
  final double maxWidth;

  @override
  State<FabToolbar> createState() => _FabToolbarState();
}

class _FabToolbarState extends State<FabToolbar>
    with SingleTickerProviderStateMixin {
  late final AnimationController _t = AnimationController.unbounded(
    vsync: this,
  );
  final FocusNode _focus = FocusNode(debugLabel: 'FabToolbar');
  bool _open = false;

  @override
  void dispose() {
    _t.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _set(bool open) {
    if (open == _open) return;
    final theme = NiHiTheme.of(context);
    setState(() => _open = open);
    _t.springTo(
      open ? 1 : 0,
      open ? theme.bouncy : theme.snappy,
      animate: !MediaQuery.disableAnimationsOf(context),
    );
    if (theme.haptics) HapticFeedback.lightImpact();
    // Keeps Escape working after a tap, which doesn't move focus.
    if (open && !_focus.hasFocus) _focus.requestFocus();
    widget.onOpenChanged?.call(open);
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final fill = widget.color ?? theme.accent;
    final on = widget.color == null
        ? theme.onAccent
        : NiHiTheme.contentOn(widget.color!);
    final size = widget.size;
    final count = widget.actions.length;
    return LayoutBuilder(
      builder: (context, box) {
        final double limit = box.maxWidth.isFinite
            ? box.maxWidth
            : widget.maxWidth;
        final full = limit.clamp(size, widget.maxWidth);
        return Focus(
          focusNode: _focus,
          skipTraversal: true,
          onKeyEvent: (node, event) {
            if (!_open ||
                event is! KeyDownEvent ||
                event.logicalKey != LogicalKeyboardKey.escape) {
              return KeyEventResult.ignored;
            }
            _set(false);
            return KeyEventResult.handled;
          },
          child: Align(
            alignment: AlignmentDirectional.centerEnd,
            child: AnimatedBuilder(
              animation: _t,
              builder: (context, _) {
                final t = _t.value;
                // A parent narrower than the button (such as an empty first layout)
                // wins over the minimum.
                final width = (size + (full - size) * t)
                    .clamp(math.min(size * 0.92, limit), limit)
                    .toDouble();
                return Container(
                  width: width,
                  height: size,
                  clipBehavior: Clip.antiAlias,
                  decoration: BoxDecoration(
                    color: theme.glass ? null : fill,
                    borderRadius: BorderRadius.circular(size / 2),
                    boxShadow: [
                      BoxShadow(
                        // A shadow shows through glass, so it is lighter there.
                        color: theme.glass
                            ? theme.shadow.withValues(
                                alpha: theme.shadow.a * 0.4,
                              )
                            : theme.shadow,
                        blurRadius: 16,
                        offset: const Offset(0, 6),
                      ),
                    ],
                  ),
                  child: NiHiGlass(
                    borderRadius: BorderRadius.circular(size / 2),
                    tint: fill.withValues(alpha: 0.72),
                    child: OverflowBox(
                      alignment: AlignmentDirectional.centerEnd,
                      minWidth: full,
                      maxWidth: full,
                      child: ArrowKeyGroup(
                        axis: Axis.horizontal,
                        child: Row(
                          children: [
                            const SizedBox(width: 8),
                            for (var i = 0; i < count; i++)
                              Expanded(
                                child: _ActionCell(
                                  action: widget.actions[i],
                                  // Each action starts a little after the one
                                  // before it, from the button outwards.
                                  t: ((t - (count - 1 - i) * 0.08) / 0.7).clamp(
                                    0.0,
                                    1.0,
                                  ),
                                  open: _open,
                                  color: on,
                                  onTap: () {
                                    _set(false);
                                    widget.actions[i].onPressed();
                                  },
                                ),
                              ),
                            SizedBox.square(
                              dimension: size,
                              child: Pressable(
                                onTap: () => _set(!_open),
                                semanticLabel: _open
                                    ? widget.closeLabel
                                    : widget.openLabel,
                                expanded: _open,
                                radius: size / 2,
                                scale: 0.9,
                                child: Center(
                                  child: Transform.rotate(
                                    angle: 0.785398 * t,
                                    child: Icon(
                                      widget.icon,
                                      size: 26,
                                      color: on,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        );
      },
    );
  }
}

class _ActionCell extends StatelessWidget {
  const _ActionCell({
    required this.action,
    required this.t,
    required this.open,
    required this.color,
    required this.onTap,
  });

  final FabAction action;
  final double t;
  final bool open;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    if (t == 0 && !open) return const SizedBox.shrink();
    return ExcludeSemantics(
      excluding: !open,
      child: IgnorePointer(
        ignoring: !open,
        child: Opacity(
          opacity: t,
          child: Transform.scale(
            scale: 0.5 + 0.5 * t,
            child: Pressable(
              onTap: onTap,
              semanticLabel: action.label,
              radius: 22,
              scale: 0.88,
              child: SizedBox(
                height: 48,
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  spacing: 2,
                  children: [
                    Icon(action.icon, size: 22, color: color),
                    Text(
                      action.label,
                      maxLines: 1,
                      overflow: TextOverflow.fade,
                      softWrap: false,
                      style: TextStyle(
                        color: color,
                        fontSize: 11,
                        height: 1.2,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
