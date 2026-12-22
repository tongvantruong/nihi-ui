// ---nihi
// title: Spring Builder
// description: Rebuilds its child with a value that springs to every new target, keeping its speed when the target changes halfway.
// category: foundation
// tags: animation, spring, implicit, tween, physics, builder
// use: Any property that should follow state with a spring instead of a fixed duration.
// avoid: A finger drives the value directly. Use an AnimationController with springTo, so the release velocity carries over.
// motion: Runs a real spring simulation. With reduced motion the value jumps straight to its target.
// ---

import 'dart:async';

import 'package:flutter/widgets.dart';

import '../theme/nihi_theme.dart';

/// Animates to [value] with a spring whenever it changes.
///
/// The value passed to [builder] can overshoot, so clamp it before using it
/// as an opacity or a size.
///
/// ```dart
/// SpringBuilder(
///   value: open ? 1 : 0,
///   builder: (context, t, child) =>
///       Transform.rotate(angle: t * 3.14, child: child),
///   child: const Icon(Icons.expand_more),
/// )
/// ```
class SpringBuilder extends StatefulWidget {
  /// Creates an implicitly animated spring.
  const SpringBuilder({
    super.key,
    required this.value,
    this.from,
    this.delay = Duration.zero,
    this.spring,
    required this.builder,
    this.child,
  });

  /// The target.
  final double value;

  /// Where the first build starts. Null starts at [value], without moving.
  final double? from;

  /// How long the entrance from [from] waits. Later changes never wait.
  final Duration delay;

  /// The spring. Defaults to [NiHiTheme.smooth].
  final SpringDescription? spring;

  /// Builds with the current value.
  final ValueWidgetBuilder<double> builder;

  /// A subtree that does not depend on the value.
  final Widget? child;

  @override
  State<SpringBuilder> createState() => _SpringBuilderState();
}

class _SpringBuilderState extends State<SpringBuilder>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController.unbounded(
    vsync: this,
    value: widget.from ?? widget.value,
  );
  Timer? _delay;
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    if (widget.delay == Duration.zero ||
        MediaQuery.disableAnimationsOf(context)) {
      _go();
    } else {
      _delay = Timer(widget.delay, _go);
    }
  }

  @override
  void didUpdateWidget(SpringBuilder oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.value != widget.value && _delay?.isActive != true) _go();
  }

  @override
  void dispose() {
    _delay?.cancel();
    _controller.dispose();
    super.dispose();
  }

  void _go() {
    if (_controller.value == widget.value && !_controller.isAnimating) return;
    _controller.springTo(
      widget.value,
      widget.spring ?? NiHiTheme.of(context).smooth,
      animate: !MediaQuery.disableAnimationsOf(context),
    );
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: _controller,
    builder: (context, child) =>
        widget.builder(context, _controller.value, child),
    child: widget.child,
  );
}
