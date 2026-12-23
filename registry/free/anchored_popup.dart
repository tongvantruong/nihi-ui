// ---nihi
// title: Anchored Popup
// description: Opens any content next to the element that was tapped, flips to stay on screen and grows out of its anchor.
// category: foundation
// tags: popover, popup, overlay, menu, dropdown, anchor, position
// use: A small panel belongs to one control, such as a filter, a color picker or a quick form.
// avoid: The content needs the whole screen or several steps. Use Spring Bottom Sheet.
// keys: Escape = Closes the popup | Tab = Stays inside the popup
// motion: Springs out of the edge that touches its anchor.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';

import '../theme/nihi_theme.dart';

/// Shows [builder]'s content in a card next to the widget [context] belongs to.
///
/// It opens below the anchor, or above when there is more room there. Close
/// it with `Navigator.pop(context, result)`, by tapping outside or with
/// Escape. Use a [Builder] when the anchor has no context of its own.
///
/// ```dart
/// Builder(
///   builder: (context) => SpringButton(
///     label: 'Filter',
///     onPressed: () => showAnchoredPopup<void>(
///       context: context,
///       semanticLabel: 'Filter',
///       builder: (context) => const FilterForm(),
///     ),
///   ),
/// )
/// ```
Future<T?> showAnchoredPopup<T>({
  required BuildContext context,
  required WidgetBuilder builder,
  required String semanticLabel,
  double width = 240,
  bool matchAnchorWidth = false,
}) {
  final navigator = Navigator.of(context);
  final box = context.findRenderObject()! as RenderBox;
  final anchor =
      box.localToGlobal(
        Offset.zero,
        ancestor: navigator.context.findRenderObject(),
      ) &
      box.size;
  return navigator.push(
    _PopupRoute<T>(
      anchor: anchor,
      width: matchAnchorWidth ? anchor.width : width,
      semanticLabel: semanticLabel,
      builder: InheritedTheme.capture(
        from: context,
        to: navigator.context,
      ).wrap(Builder(builder: builder)),
      spring: NiHiTheme.of(context).smooth,
      still: MediaQuery.disableAnimationsOf(context),
      ltr: Directionality.of(context) == TextDirection.ltr,
    ),
  );
}

class _PopupRoute<T> extends PopupRoute<T> {
  _PopupRoute({
    required this.anchor,
    required this.width,
    required this.semanticLabel,
    required this.builder,
    required this.spring,
    required this.still,
    required this.ltr,
  });

  final Rect anchor;
  final double width;
  final String semanticLabel;
  final Widget builder;
  final SpringDescription spring;
  final bool still;
  final bool ltr;

  @override
  Color? get barrierColor => null;
  @override
  bool get barrierDismissible => true;
  @override
  String? get barrierLabel => 'Close $semanticLabel';
  @override
  Duration get transitionDuration =>
      still ? Duration.zero : const Duration(milliseconds: 300);

  @override
  Simulation? createSimulation({required bool forward}) => still
      ? null
      : SpringSimulation(
          spring,
          controller!.value,
          forward ? 1 : 0,
          controller!.velocity,
          tolerance: const Tolerance(distance: 0.002, velocity: 0.02),
        );

  @override
  Widget buildPage(
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
  ) {
    final theme = NiHiTheme.of(context);
    return LayoutBuilder(
      builder: (context, constraints) {
        final safe =
            MediaQuery.paddingOf(context) + MediaQuery.viewInsetsOf(context);
        final below = constraints.maxHeight - safe.bottom - anchor.bottom - 16;
        final above = anchor.top - safe.top - 16;
        final up = below < 220 && above > below;
        final room = (up ? above : below).clamp(48.0, 480.0);
        final width = this.width.clamp(48.0, constraints.maxWidth - 16);
        // Lines up with the leading edge, then slides back on screen.
        final left = (ltr ? anchor.left : anchor.right - width).clamp(
          8.0,
          constraints.maxWidth - width - 8,
        );
        final originX = ((anchor.center.dx - left) / width).clamp(0.0, 1.0);
        return Stack(
          children: [
            Positioned(
              left: left,
              width: width,
              top: up ? null : anchor.bottom + 8,
              bottom: up ? constraints.maxHeight - anchor.top + 8 : null,
              child: AnimatedBuilder(
                animation: animation,
                builder: (context, child) => Opacity(
                  opacity: (animation.value * 1.6).clamp(0.0, 1.0),
                  child: Transform.scale(
                    scale:
                        0.8 +
                        0.2 *
                            Curves.easeOutBack.transform(
                              animation.value.clamp(0.0, 1.0),
                            ),
                    alignment: Alignment(originX * 2 - 1, up ? 1 : -1),
                    child: child,
                  ),
                ),
                child: Semantics(
                  scopesRoute: true,
                  explicitChildNodes: true,
                  namesRoute: true,
                  label: semanticLabel,
                  child: ConstrainedBox(
                    constraints: BoxConstraints(maxHeight: room),
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        color: theme.surface,
                        borderRadius: BorderRadius.circular(theme.radiusMedium),
                        border: Border.all(color: theme.line),
                        boxShadow: [
                          BoxShadow(
                            color: theme.shadow,
                            blurRadius: 28,
                            offset: const Offset(0, 10),
                          ),
                        ],
                      ),
                      child: Material(
                        type: MaterialType.transparency,
                        child: SingleChildScrollView(child: builder),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}
