// ---nihi
// title: Marquee
// description: An endless row that glides sideways, can be dragged and thrown, and stops while touched.
// category: effects
// tags: marquee, ticker, logos, scroll, loop, carousel, song title
// use: Logos, partner names or a song title that doesn't fit.
// avoid: People need to read or tap every item.
// a11y: Items are read once. Reduced motion shows a normal scrolling row.
// motion: Runs at a constant speed and takes over the speed of a throw.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/scheduler.dart';

/// A row that repeats forever.
///
/// ```dart
/// Marquee(
///   children: [for (final name in partners) Text(name)],
/// )
/// ```
class Marquee extends StatefulWidget {
  /// Creates a marquee.
  const Marquee({
    super.key,
    required this.children,
    this.speed = 40,
    this.spacing = 32,
  });

  /// The items of one round.
  final List<Widget> children;

  /// Pixels per second. Negative runs backward.
  final double speed;

  /// Space between items.
  final double spacing;

  @override
  State<Marquee> createState() => _MarqueeState();
}

class _MarqueeState extends State<Marquee> with SingleTickerProviderStateMixin {
  late final Ticker _ticker = createTicker(_tick);
  final ValueNotifier<double> _shift = ValueNotifier(0);
  Duration _before = Duration.zero;
  double _velocity = 0;
  bool _held = false;

  @override
  void initState() {
    super.initState();
    _velocity = widget.speed;
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final still = MediaQuery.disableAnimationsOf(context);
    if (still && _ticker.isActive) _ticker.stop();
    if (!still && !_ticker.isActive) {
      _before = Duration.zero;
      _ticker.start();
    }
  }

  void _tick(Duration now) {
    final seconds = (now - _before).inMicroseconds / 1e6;
    _before = now;
    if (_held || seconds > 0.2) return;
    // A thrown row eases back to its own speed.
    _velocity += (widget.speed - _velocity) * (seconds * 2.2).clamp(0, 1);
    _shift.value += _velocity * seconds;
  }

  @override
  void dispose() {
    _ticker.dispose();
    _shift.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final round = [
      for (final child in widget.children)
        Padding(
          padding: EdgeInsetsDirectional.only(end: widget.spacing),
          child: child,
        ),
    ];
    if (MediaQuery.disableAnimationsOf(context)) {
      return SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(children: round),
      );
    }
    final sign = Directionality.of(context) == TextDirection.rtl ? 1 : -1;
    return MouseRegion(
      onEnter: (_) => _held = true,
      onExit: (_) => _held = false,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        excludeFromSemantics: true,
        onHorizontalDragDown: (_) => _held = true,
        onHorizontalDragCancel: () => _held = false,
        onHorizontalDragUpdate: (d) => _shift.value += d.delta.dx * sign,
        onHorizontalDragEnd: (d) {
          _held = false;
          _velocity = (d.velocity.pixelsPerSecond.dx * sign).clamp(-1600, 1600);
        },
        child: ClipRect(
          child: _Loop(
            shift: _shift,
            rtl: sign == 1,
            child: Row(mainAxisSize: MainAxisSize.min, children: round),
          ),
        ),
      ),
    );
  }
}

/// Lays out one round and paints it as often as it takes to fill the width.
class _Loop extends SingleChildRenderObjectWidget {
  const _Loop({required this.shift, required this.rtl, super.child});

  final ValueNotifier<double> shift;
  final bool rtl;

  @override
  _RenderLoop createRenderObject(BuildContext context) =>
      _RenderLoop(shift, rtl);

  @override
  void updateRenderObject(BuildContext context, _RenderLoop renderObject) =>
      renderObject.rtl = rtl;
}

class _RenderLoop extends RenderProxyBox {
  _RenderLoop(this.shift, this._rtl);

  final ValueNotifier<double> shift;

  bool _rtl;
  set rtl(bool value) {
    if (value == _rtl) return;
    _rtl = value;
    markNeedsPaint();
  }

  @override
  bool get isRepaintBoundary => true;

  @override
  void attach(PipelineOwner owner) {
    super.attach(owner);
    shift.addListener(markNeedsPaint);
  }

  @override
  void detach() {
    shift.removeListener(markNeedsPaint);
    super.detach();
  }

  @override
  void performLayout() {
    child!.layout(
      BoxConstraints(maxHeight: constraints.maxHeight),
      parentUsesSize: true,
    );
    size = constraints.constrain(
      Size(
        constraints.hasBoundedWidth ? constraints.maxWidth : child!.size.width,
        child!.size.height,
      ),
    );
  }

  // The copies are pictures of the same row, so they don't react to taps.
  @override
  bool hitTestChildren(BoxHitTestResult result, {required Offset position}) =>
      false;

  @override
  void paint(PaintingContext context, Offset offset) {
    final width = child!.size.width;
    if (width <= 0) return;
    final from = -(shift.value % width);
    for (var x = from; x < size.width; x += width) {
      final dx = _rtl ? size.width - x - width : x;
      context.paintChild(child!, offset + Offset(dx, 0));
    }
  }
}
