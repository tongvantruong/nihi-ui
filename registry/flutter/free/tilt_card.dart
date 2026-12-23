// ---nihi
// title: Tilt Card
// description: A card that leans toward the finger or cursor, with a glare that moves across it.
// category: cards
// tags: tilt, 3d, card, parallax, glare, hover, product
// use: One hero card, such as a ticket, badge or product.
// avoid: The card scrolls in a long list.
// a11y: Decoration only. Reduced motion keeps the card flat.
// motion: Two springs, one per axis, bring it back to flat when released.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// Tilts [child] in perspective.
///
/// ```dart
/// TiltCard(child: const TicketCard())
/// ```
class TiltCard extends StatefulWidget {
  /// Creates a tilting card.
  const TiltCard({
    super.key,
    required this.child,
    this.maxTilt = 0.22,
    this.radius,
  });

  /// The card.
  final Widget child;

  /// Largest angle in radians.
  final double maxTilt;

  /// Corner radius of the glare. Defaults to [NiHiTheme.radiusLarge].
  final double? radius;

  @override
  State<TiltCard> createState() => _TiltCardState();
}

class _TiltCardState extends State<TiltCard> {
  /// From -1 to 1 on each axis.
  Offset _lean = Offset.zero;

  void _follow(Offset local) {
    if (MediaQuery.disableAnimationsOf(context)) return;
    final size = context.size!;
    setState(
      () => _lean = Offset(
        (local.dx / size.width * 2 - 1).clamp(-1.0, 1.0),
        (local.dy / size.height * 2 - 1).clamp(-1.0, 1.0),
      ),
    );
  }

  void _rest([Object? _]) => setState(() => _lean = Offset.zero);

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    const spring = SpringDescription(mass: 1, stiffness: 150, damping: 13);
    return MouseRegion(
      onHover: (e) => _follow(e.localPosition),
      onExit: _rest,
      child: Listener(
        onPointerDown: (e) => _follow(e.localPosition),
        onPointerMove: (e) => _follow(e.localPosition),
        onPointerUp: _rest,
        onPointerCancel: _rest,
        child: SpringBuilder(
          value: _lean.dx,
          spring: spring,
          builder: (context, x, child) => SpringBuilder(
            value: _lean.dy,
            spring: spring,
            builder: (context, y, _) => Transform(
              alignment: Alignment.center,
              transform: Matrix4.identity()
                ..setEntry(3, 2, 0.0014)
                ..rotateX(-y * widget.maxTilt)
                ..rotateY(x * widget.maxTilt),
              child: DecoratedBox(
                position: DecorationPosition.foreground,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(
                    widget.radius ?? theme.radiusLarge,
                  ),
                  gradient: RadialGradient(
                    center: Alignment(-x, -y),
                    radius: 1.1,
                    colors: [
                      Color.fromRGBO(
                        255,
                        255,
                        255,
                        ((x.abs() + y.abs()) * 0.2).clamp(0.0, 0.3),
                      ),
                      const Color(0x00FFFFFF),
                    ],
                  ),
                ),
                child: child,
              ),
            ),
          ),
          child: widget.child,
        ),
      ),
    );
  }
}
