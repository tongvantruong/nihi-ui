// ---nihi
// title: Action Sheet
// description: A short list of actions that rises from the bottom, with a separate cancel button and swipe to dismiss.
// category: overlays
// tags: action sheet, bottom sheet, share, options, menu, cupertino
// use: Choices about one thing, reachable with a thumb, such as photo options.
// avoid: The content scrolls or has several heights. Use Spring Bottom Sheet.
// keys: Arrow Up or Down = Moves between actions | Letters = Jump to an action by its name | Tab = Moves between actions | Escape = Cancels
// a11y: Announced as a new route, and focus stays inside until it closes.
// motion: Springs up from below and can be flicked away.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import '../free/arrow_key_group.dart';

/// One row of a [showActionSheet].
@immutable
class SheetAction<T> {
  /// Creates an action.
  const SheetAction({
    required this.label,
    required this.value,
    this.icon,
    this.destructive = false,
  });

  /// The text of the row.
  final String label;

  /// Returned by [showActionSheet] when the row is tapped.
  final T value;

  /// Icon before the text.
  final IconData? icon;

  /// Draws the row in the danger color.
  final bool destructive;
}

/// Shows actions at the bottom and returns the picked value, or null.
///
/// ```dart
/// final source = await showActionSheet<ImageSource>(
///   context: context,
///   title: 'Change photo',
///   actions: const [
///     SheetAction(label: 'Take a photo', value: ImageSource.camera),
///     SheetAction(label: 'Choose from library', value: ImageSource.gallery),
///   ],
/// );
/// ```
Future<T?> showActionSheet<T>({
  required BuildContext context,
  required String title,
  required List<SheetAction<T>> actions,
  String? message,
  String cancelLabel = 'Cancel',
}) {
  final still = MediaQuery.disableAnimationsOf(context);
  return Navigator.of(context).push(
    _SheetRoute<T>(
      title: title,
      message: message,
      actions: actions,
      cancelLabel: cancelLabel,
      spring: NiHiTheme.of(context).smooth,
      scrim: NiHiTheme.of(context).scrim,
      still: still,
    ),
  );
}

class _SheetRoute<T> extends PopupRoute<T> {
  _SheetRoute({
    required this.title,
    required this.message,
    required this.actions,
    required this.cancelLabel,
    required this.spring,
    required this.scrim,
    required this.still,
  });

  final String title;
  final String? message;
  final List<SheetAction<T>> actions;
  final String cancelLabel;
  final SpringDescription spring;
  final Color scrim;
  final bool still;

  @override
  Color? get barrierColor => scrim;
  @override
  bool get barrierDismissible => true;
  @override
  String? get barrierLabel => cancelLabel;
  @override
  Duration get transitionDuration =>
      still ? Duration.zero : const Duration(milliseconds: 380);
  @override
  Simulation? createSimulation({required bool forward}) => still
      ? null
      : SpringSimulation(
          spring,
          controller!.value,
          forward ? 1 : 0,
          controller!.velocity,
          tolerance: const Tolerance(velocity: 0.01),
        );

  @override
  Widget buildPage(
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
  ) {
    final theme = NiHiTheme.of(context);
    BoxDecoration card() => BoxDecoration(
      color: theme.surface,
      borderRadius: BorderRadius.circular(22),
    );
    Widget row(String label, VoidCallback onTap, {IconData? icon, Color? ink}) {
      final color = ink ?? theme.onSurface;
      return Pressable(
        onTap: onTap,
        semanticLabel: label,
        radius: 22,
        scale: 0.98,
        child: Container(
          constraints: const BoxConstraints(minHeight: 56),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            spacing: 12,
            children: [
              if (icon != null) Icon(icon, color: color, size: 22),
              Flexible(
                child: Text(
                  label,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: color,
                    fontSize: 17,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
            ],
          ),
        ),
      );
    }

    var height = 1.0;
    return SafeArea(
      child: Align(
        alignment: Alignment.bottomCenter,
        child: AnimatedBuilder(
          animation: animation,
          builder: (context, child) => FractionalTranslation(
            translation: Offset(0, 1 - animation.value),
            child: child,
          ),
          child: Builder(
            builder: (context) => GestureDetector(
              excludeFromSemantics: true,
              onVerticalDragStart: (_) => height =
                  (context.findRenderObject()! as RenderBox).size.height,
              onVerticalDragUpdate: (d) =>
                  controller!.value -= d.delta.dy / height,
              onVerticalDragEnd: (d) {
                final velocity = d.velocity.pixelsPerSecond.dy;
                if (velocity > 500 || controller!.value < 0.6) {
                  Navigator.pop(context);
                } else {
                  controller!.animateWith(
                    SpringSimulation(
                      spring,
                      controller!.value,
                      1,
                      -velocity / height,
                    ),
                  );
                }
              },
              child: Semantics(
                scopesRoute: true,
                namesRoute: true,
                explicitChildNodes: true,
                label: title,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 420),
                  child: Padding(
                    padding: const EdgeInsets.all(10),
                    child: Material(
                      type: MaterialType.transparency,
                      child: ArrowKeyGroup(
                        axis: Axis.vertical,
                        autofocus: true,
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          spacing: 8,
                          children: [
                            Flexible(
                              child: DecoratedBox(
                                decoration: card(),
                                child: SingleChildScrollView(
                                  child: Column(
                                    children: [
                                      Padding(
                                        padding: const EdgeInsets.fromLTRB(
                                          20,
                                          16,
                                          20,
                                          12,
                                        ),
                                        child: Text(
                                          [title, ?message].join('\n'),
                                          textAlign: TextAlign.center,
                                          style: TextStyle(
                                            color: theme.muted,
                                            fontSize: 14,
                                            height: 1.45,
                                          ),
                                        ),
                                      ),
                                      for (final action in actions) ...[
                                        Divider(height: 1, color: theme.line),
                                        row(
                                          action.label,
                                          () => Navigator.pop(
                                            context,
                                            action.value,
                                          ),
                                          icon: action.icon,
                                          ink: action.destructive
                                              ? theme.danger
                                              : null,
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                              ),
                            ),
                            DecoratedBox(
                              decoration: card(),
                              child: row(
                                cancelLabel,
                                () => Navigator.pop(context),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
