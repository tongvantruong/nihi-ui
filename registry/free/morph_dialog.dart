// ---nihi
// title: Morph Dialog
// description: A dialog that grows out of the widget that opened it and collapses back into it, on one interruptible spring.
// category: overlays
// tags: dialog, modal, container transform, shared element, popup, spring
// use: A short decision or a few details that belong to the widget that was tapped.
// avoid: Nothing on screen leads to it. Use Spring Alert.
// keys: Escape = Closes the dialog
// a11y: The focus moves into the dialog and returns to its trigger.
// motion: One spring drives the size, corners and content, and can be reversed halfway.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/rendering.dart';

import '../theme/nihi_theme.dart';

/// A trigger that transforms into a dialog.
///
/// [closedBuilder] draws the trigger in the page. Call its `open` callback to
/// expand it; the future completes with the value passed to `Navigator.pop`.
/// The dialog closes with the barrier, Escape, the system back gesture, or
/// `Navigator.pop`. With reduced motion it appears without the transform.
///
/// ```dart
/// MorphDialog<bool>(
///   semanticLabel: 'Delete project',
///   closedBuilder: (context, open) =>
///       FilledButton(onPressed: open, child: const Text('Delete')),
///   dialogBuilder: (context) => DeleteProjectForm(
///     onConfirm: () => Navigator.pop(context, true),
///   ),
/// )
/// ```
class MorphDialog<T> extends StatefulWidget {
  /// Creates a trigger that morphs into a dialog.
  const MorphDialog({
    super.key,
    required this.closedBuilder,
    required this.dialogBuilder,
    required this.semanticLabel,
    this.maxWidth = 400,
    this.closedColor,
    this.closedRadius,
    this.dialogColor,
    this.barrierDismissible = true,
  });

  /// Builds the trigger. It must call `open`, usually from a button.
  final Widget Function(BuildContext context, Future<T?> Function() open)
  closedBuilder;

  /// Builds the dialog content. It scrolls when taller than the screen.
  final WidgetBuilder dialogBuilder;

  /// The dialog's name, announced by screen readers when it opens.
  final String semanticLabel;

  /// The widest the dialog can be.
  final double maxWidth;

  /// Surface color at the trigger end. Match it to the trigger's background.
  /// Defaults to [NiHiTheme.accent].
  final Color? closedColor;

  /// Corner radius at the trigger end. Defaults to a fully rounded pill.
  final double? closedRadius;

  /// Dialog background. Defaults to [NiHiTheme.surface].
  final Color? dialogColor;

  /// Whether tapping outside, or pressing Escape, closes the dialog.
  final bool barrierDismissible;

  @override
  State<MorphDialog<T>> createState() => _MorphDialogState<T>();
}

class _MorphDialogState<T> extends State<MorphDialog<T>> {
  bool _open = false;

  /// The trigger's current bounds within [navigator], or null once unmounted.
  Rect? _triggerRect(NavigatorState navigator) {
    if (!mounted) return null;
    final box = context.findRenderObject() as RenderBox?;
    final overlay = navigator.overlay?.context.findRenderObject();
    if (box == null || !box.hasSize || overlay == null) return null;
    return box.localToGlobal(Offset.zero, ancestor: overlay) & box.size;
  }

  Future<T?> _show() async {
    final navigator = Navigator.of(context);
    final rect = _triggerRect(navigator);
    if (_open || rect == null) return null;
    final theme = NiHiTheme.of(context);
    final route = _MorphRoute<T>(
      triggerRect: () => _triggerRect(navigator),
      initialRect: rect,
      closed: widget.closedBuilder(context, () async => null),
      dialogBuilder: widget.dialogBuilder,
      semanticLabel: widget.semanticLabel,
      maxWidth: widget.maxWidth,
      closedColor: widget.closedColor ?? theme.accent,
      closedRadius: widget.closedRadius ?? rect.shortestSide / 2,
      dialogColor: widget.dialogColor ?? theme.surface,
      theme: theme,
      animate: !MediaQuery.disableAnimationsOf(context),
      dismissible: widget.barrierDismissible,
      closeLabel: MaterialLocalizations.of(context).modalBarrierDismissLabel,
      capturedThemes: InheritedTheme.capture(
        from: context,
        to: navigator.context,
      ),
    );
    setState(() => _open = true);
    final result = await navigator.push(route);
    // The trigger stays hidden until the surface has collapsed onto it.
    await route.completed;
    if (mounted) setState(() => _open = false);
    return result;
  }

  @override
  Widget build(BuildContext context) => Visibility(
    visible: !_open,
    maintainSize: true,
    maintainAnimation: true,
    maintainState: true,
    child: widget.closedBuilder(context, _show),
  );
}

class _MorphRoute<T> extends PopupRoute<T> {
  _MorphRoute({
    required this.triggerRect,
    required this.initialRect,
    required this.closed,
    required this.dialogBuilder,
    required this.semanticLabel,
    required this.maxWidth,
    required this.closedColor,
    required this.closedRadius,
    required this.dialogColor,
    required this.theme,
    required this.animate,
    required this.dismissible,
    required this.closeLabel,
    required this.capturedThemes,
  });

  final ValueGetter<Rect?> triggerRect;
  final Rect initialRect;
  final Widget closed;
  final WidgetBuilder dialogBuilder;
  final String semanticLabel;
  final double maxWidth;
  final Color closedColor;
  final double closedRadius;
  final Color dialogColor;
  final NiHiTheme theme;
  final bool animate;
  final bool dismissible;
  final String closeLabel;
  final CapturedThemes capturedThemes;

  @override
  bool get barrierDismissible => dismissible;

  @override
  String get barrierLabel => closeLabel;

  // The scrim is painted in buildPage: Flutter's own barrier curve does not
  // accept the values above 1 that a spring produces.
  @override
  Color? get barrierColor => null;

  @override
  Duration get transitionDuration =>
      animate ? const Duration(milliseconds: 400) : Duration.zero;

  @override
  AnimationController createAnimationController() =>
      AnimationController.unbounded(vsync: navigator!, debugLabel: 'Morph');

  // Starting from the current value and velocity keeps the motion continuous
  // when the dialog is closed while it is still opening.
  @override
  Simulation createSimulation({required bool forward}) {
    final target = forward ? 1.0 : 0.0;
    return SpringSimulation(
      forward ? theme.smooth : theme.snappy,
      animate ? controller!.value : target,
      target,
      animate ? controller!.velocity : 0,
      tolerance: const Tolerance(distance: 0.001, velocity: 0.01),
    );
  }

  @override
  Widget buildPage(
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
  ) {
    final dialog = Semantics(
      scopesRoute: true,
      namesRoute: true,
      explicitChildNodes: true,
      label: semanticLabel,
      child: Material(
        type: MaterialType.transparency,
        child: SingleChildScrollView(
          primary: false,
          child: Builder(builder: dialogBuilder),
        ),
      ),
    );
    return capturedThemes.wrap(
      Stack(
        fit: StackFit.expand,
        children: [
          IgnorePointer(
            child: AnimatedBuilder(
              animation: animation,
              builder: (context, _) => ColoredBox(
                color: theme.scrim.withValues(
                  alpha: theme.scrim.a * animation.value.clamp(0.0, 1.0),
                ),
              ),
            ),
          ),
          _MorphSurface(
            animation: animation,
            triggerRect: triggerRect,
            initialRect: initialRect,
            padding:
                MediaQuery.viewPaddingOf(context) +
                MediaQuery.viewInsetsOf(context) +
                const EdgeInsets.all(24),
            maxWidth: maxWidth,
            closedColor: closedColor,
            closedRadius: closedRadius,
            dialogColor: dialogColor,
            dialogRadius: theme.radiusLarge,
            shadow: theme.shadow,
            closed: IgnorePointer(
              child: ExcludeFocus(child: ExcludeSemantics(child: closed)),
            ),
            dialog: dialog,
          ),
        ],
      ),
    );
  }
}

enum _MorphSlot { closed, dialog }

/// Lays the dialog out once at its final size, then only repaints while
/// morphing, so the content never reflows mid-animation.
class _MorphSurface
    extends SlottedMultiChildRenderObjectWidget<_MorphSlot, RenderBox> {
  const _MorphSurface({
    required this.animation,
    required this.triggerRect,
    required this.initialRect,
    required this.padding,
    required this.maxWidth,
    required this.closedColor,
    required this.closedRadius,
    required this.dialogColor,
    required this.dialogRadius,
    required this.shadow,
    required this.closed,
    required this.dialog,
  });

  final Animation<double> animation;
  final ValueGetter<Rect?> triggerRect;
  final Rect initialRect;
  final EdgeInsets padding;
  final double maxWidth;
  final Color closedColor;
  final double closedRadius;
  final Color dialogColor;
  final double dialogRadius;
  final Color shadow;
  final Widget closed;
  final Widget dialog;

  @override
  Iterable<_MorphSlot> get slots => _MorphSlot.values;

  @override
  Widget childForSlot(_MorphSlot slot) => switch (slot) {
    _MorphSlot.closed => closed,
    _MorphSlot.dialog => dialog,
  };

  @override
  _RenderMorph createRenderObject(BuildContext context) => _RenderMorph(this);

  @override
  void updateRenderObject(BuildContext context, _RenderMorph renderObject) =>
      renderObject.config = this;
}

class _RenderMorph extends RenderBox
    with SlottedContainerRenderObjectMixin<_MorphSlot, RenderBox> {
  _RenderMorph(this._config) : _begin = _config.initialRect;

  _MorphSurface _config;
  set config(_MorphSurface value) {
    if (attached && value.animation != _config.animation) {
      _config.animation.removeListener(_onTick);
      value.animation.addListener(_onTick);
    }
    _config = value;
    markNeedsLayout();
  }

  Rect _begin;
  Rect _end = Rect.zero;

  RenderBox get _closed => childForSlot(_MorphSlot.closed)!;
  RenderBox get _dialog => childForSlot(_MorphSlot.dialog)!;

  double get _t => _config.animation.value;

  /// The surface's current bounds. Springs may carry it slightly past [_end].
  Rect get _rect {
    final rect = Rect.lerp(_begin, _end, _t)!;
    return Rect.fromCenter(
      center: rect.center,
      width: math.max(0, rect.width),
      height: math.max(0, rect.height),
    );
  }

  void _onTick() {
    // The page may have scrolled or resized while the dialog was open. Read
    // here because other render objects can't be measured during layout.
    _begin = _config.triggerRect() ?? _begin;
    markNeedsPaint();
    markNeedsSemanticsUpdate();
  }

  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    _config.animation.addListener(_onTick);
  }

  @override
  void detach() {
    _config.animation.removeListener(_onTick);
    super.detach();
  }

  @override
  bool get sizedByParent => true;

  @override
  Size computeDryLayout(BoxConstraints constraints) => constraints.biggest;

  @override
  void performLayout() {
    _closed.layout(BoxConstraints.tight(_begin.size));
    final area = _config.padding.deflateRect(Offset.zero & size);
    final width = math.max(0.0, math.min(_config.maxWidth, area.width));
    _dialog.layout(
      BoxConstraints(
        minWidth: width,
        maxWidth: width,
        maxHeight: math.max(0, area.height),
      ),
      parentUsesSize: true,
    );
    _end = Alignment.center.inscribe(_dialog.size, area);
  }

  /// Maps the dialog's own coordinates onto the current surface.
  Matrix4 get _dialogTransform {
    final rect = _rect;
    final scale = _end.width == 0 ? 1.0 : rect.width / _end.width;
    return Matrix4.translationValues(rect.left, rect.top, 0)
      ..multiply(Matrix4.diagonal3Values(scale, scale, 1));
  }

  @override
  bool get alwaysNeedsCompositing => true;

  static double _interval(double t, double begin, double end) =>
      ((t - begin) / (end - begin)).clamp(0.0, 1.0);

  @override
  void paint(PaintingContext context, Offset offset) {
    final t = _t.clamp(0.0, 1.0);
    final rect = _rect.shift(offset);
    final radius =
        _config.closedRadius +
        (_config.dialogRadius - _config.closedRadius) * t;
    final shape = RRect.fromRectAndRadius(
      rect,
      Radius.circular(math.min(math.max(0, radius), rect.shortestSide / 2)),
    );

    context.canvas.drawRRect(
      shape.shift(Offset(0, 12 * t)),
      Paint()
        ..color = _config.shadow.withValues(alpha: _config.shadow.a * t)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 20),
    );
    context.pushClipRRect(
      true,
      offset,
      shape.outerRect.shift(-offset),
      shape.shift(-offset),
      (context, offset) {
        context.canvas.drawRect(
          rect,
          Paint()
            ..color = Color.lerp(
              _config.closedColor,
              _config.dialogColor,
              _interval(t, 0, 0.5),
            )!,
        );
        // The trigger leaves before the dialog content arrives.
        final closedAlpha = (255 * (1 - _interval(t, 0, 0.3))).round();
        if (closedAlpha > 0) {
          context.pushOpacity(
            rect.center - _closed.size.center(Offset.zero),
            closedAlpha,
            (context, offset) => context.paintChild(_closed, offset),
          );
        }
        final dialogAlpha = (255 * _interval(t, 0.25, 0.7)).round();
        if (dialogAlpha > 0) {
          context.pushOpacity(offset, dialogAlpha, (context, offset) {
            context.pushTransform(
              true,
              offset,
              _dialogTransform,
              (context, offset) => context.paintChild(_dialog, offset),
            );
          });
        }
      },
    );
  }

  @override
  bool hitTestSelf(Offset position) => false;

  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) {
    if (!_rect.contains(position)) return false;
    result.addWithPaintTransform(
      transform: _dialogTransform,
      position: position,
      hitTest: (result, position) =>
          _dialog.hitTest(result, position: position),
    );
    // The surface itself never lets a tap through to the barrier.
    return true;
  }

  @override
  void applyPaintTransform(RenderBox child, Matrix4 transform) {
    if (child == _dialog) {
      transform.multiply(_dialogTransform);
    } else {
      final origin = _rect.center - _closed.size.center(Offset.zero);
      transform.multiply(Matrix4.translationValues(origin.dx, origin.dy, 0));
    }
  }

  @override
  void visitChildrenForSemantics(RenderObjectVisitor visitor) =>
      visitor(_dialog);
}
