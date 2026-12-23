// ---nihi
// title: Spring Drawer
// description: A side menu that pushes the page aside, tilting and rounding it, and follows a swipe both ways.
// category: navigation
// tags: drawer, side menu, hamburger, navigation, sidebar, swipe
// use: Account, settings and rarely used destinations.
// avoid: These are the main screens of the app. Use Spring Nav Bar.
// keys: Escape = Closes the drawer
// a11y: The page behind the open drawer is hidden from screen readers, except for a button that closes it.
// motion: Follows the finger and continues with the speed of the swipe.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// Opens and closes a [SpringDrawer].
class SpringDrawerController extends ChangeNotifier {
  bool _open = false;

  /// Whether the drawer is open or opening.
  bool get isOpen => _open;

  /// Opens the drawer.
  void open() => _set(true);

  /// Closes the drawer.
  void close() => _set(false);

  /// Opens a closed drawer and closes an open one.
  void toggle() => _set(!_open);

  void _set(bool open) {
    _open = open;
    notifyListeners();
  }
}

/// A page with a menu beside it.
///
/// ```dart
/// SpringDrawer(
///   controller: drawer,
///   drawer: const AccountMenu(),
///   child: Scaffold(
///     appBar: AppBar(
///       leading: IconButton(
///         icon: const Icon(Icons.menu),
///         tooltip: 'Menu',
///         onPressed: drawer.toggle,
///       ),
///     ),
///   ),
/// )
/// ```
class SpringDrawer extends StatefulWidget {
  /// Creates a drawer around a page.
  const SpringDrawer({
    super.key,
    required this.controller,
    required this.drawer,
    required this.child,
    this.width = 280,
    this.background,
  });

  /// Opens and closes the drawer.
  final SpringDrawerController controller;

  /// The menu.
  final Widget drawer;

  /// The page.
  final Widget child;

  /// Width of the menu. It never takes more than 80% of the page.
  final double width;

  /// Color behind the menu. Defaults to a tint of [NiHiTheme.surface].
  final Color? background;

  @override
  State<SpringDrawer> createState() => _SpringDrawerState();
}

class _SpringDrawerState extends State<SpringDrawer>
    with SingleTickerProviderStateMixin {
  late final AnimationController _at = AnimationController.unbounded(
    vsync: this,
    value: widget.controller.isOpen ? 1 : 0,
  );
  double _width = 1;

  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_follow);
  }

  @override
  void didUpdateWidget(SpringDrawer oldWidget) {
    super.didUpdateWidget(oldWidget);
    oldWidget.controller.removeListener(_follow);
    widget.controller.addListener(_follow);
  }

  @override
  void dispose() {
    widget.controller.removeListener(_follow);
    _at.dispose();
    super.dispose();
  }

  void _follow([double? velocity]) {
    _at.springTo(
      widget.controller.isOpen ? 1 : 0,
      NiHiTheme.of(context).smooth,
      velocity: velocity,
      animate: !MediaQuery.disableAnimationsOf(context),
    );
    setState(() {});
  }

  double _units(double dx) =>
      (Directionality.of(context) == TextDirection.rtl ? -dx : dx) / _width;

  void _end(double velocity) {
    final open = velocity.abs() > 1.2 ? velocity > 0 : _at.value > 0.5;
    widget.controller._open = open;
    _follow(velocity.clamp(-8.0, 8.0));
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final open = widget.controller.isOpen;
    final sign = Directionality.of(context) == TextDirection.rtl ? -1 : 1;
    return CallbackShortcuts(
      bindings: {
        if (open)
          const SingleActivator(LogicalKeyboardKey.escape):
              widget.controller.close,
      },
      child: LayoutBuilder(
        builder: (context, constraints) {
          _width = widget.width.clamp(1.0, constraints.maxWidth * 0.8 + 1);
          return Material(
            color:
                widget.background ??
                Color.lerp(theme.surface, theme.onSurface, 0.07)!,
            child: Stack(
              children: [
                PositionedDirectional(
                  start: 0,
                  top: 0,
                  bottom: 0,
                  width: _width,
                  child: ExcludeFocus(
                    excluding: !open,
                    child: ExcludeSemantics(
                      excluding: !open,
                      child: SafeArea(child: widget.drawer),
                    ),
                  ),
                ),
                Positioned.fill(
                  child: AnimatedBuilder(
                    animation: _at,
                    builder: (context, page) {
                      final t = _at.value.clamp(0.0, 1.15);
                      return Transform(
                        alignment: Alignment.center,
                        transform: Matrix4.identity()
                          ..setEntry(3, 2, 0.0008)
                          ..translateByDouble(sign * _width * t, 0, 0, 1)
                          ..rotateY(-0.16 * t * sign)
                          ..scaleByDouble(1 - 0.12 * t, 1 - 0.12 * t, 1, 1),
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            boxShadow: [
                              if (t > 0)
                                BoxShadow(
                                  color: theme.shadow,
                                  blurRadius: 40 * t,
                                ),
                            ],
                          ),
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(
                              theme.radiusLarge * t,
                            ),
                            child: page,
                          ),
                        ),
                      );
                    },
                    child: GestureDetector(
                      behavior: HitTestBehavior.translucent,
                      excludeFromSemantics: true,
                      onHorizontalDragUpdate: (d) => _at.value =
                          (_at.value + _units(d.delta.dx)).clamp(0.0, 1.0),
                      onHorizontalDragEnd: (d) =>
                          _end(_units(d.velocity.pixelsPerSecond.dx)),
                      onHorizontalDragCancel: () => _end(0),
                      child: Stack(
                        children: [
                          ExcludeFocus(
                            excluding: open,
                            child: ExcludeSemantics(
                              excluding: open,
                              child: widget.child,
                            ),
                          ),
                          if (open)
                            Positioned.fill(
                              child: Semantics(
                                button: true,
                                label: 'Close menu',
                                onTap: widget.controller.close,
                                child: GestureDetector(
                                  behavior: HitTestBehavior.opaque,
                                  excludeFromSemantics: true,
                                  onTap: widget.controller.close,
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
