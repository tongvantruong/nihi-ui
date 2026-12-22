// ---nihi
// title: Spring Tooltip
// description: A small label with an arrow that pops up on tap, hover or focus and points at its target.
// category: overlays
// tags: tooltip, hint, help, info, hover, popover
// use: A short explanation of an icon or a term.
// avoid: The text is needed to finish the task. Show it on the screen. | It contains links or buttons. Use Anchored Popup.
// keys: Tab = Shows it when the target gets focus | Escape = Hides it
// a11y: The text is attached to the target, so screen readers read it without opening anything.
// motion: Pops out of the arrow and leaves faster than it came.
// ---

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// Explains [child] in a few words.
///
/// ```dart
/// SpringTooltip(
///   message: 'Includes taxes and delivery',
///   child: const Icon(Icons.info_outline),
/// )
/// ```
class SpringTooltip extends StatefulWidget {
  /// Creates a tooltip.
  const SpringTooltip({
    super.key,
    required this.message,
    required this.child,
    this.below = false,
    this.duration = const Duration(seconds: 3),
  });

  /// The explanation.
  final String message;

  /// The target. It gets a tap area of at least 44 by 44.
  final Widget child;

  /// Whether to open below the target instead of above it.
  final bool below;

  /// How long it stays after a tap.
  final Duration duration;

  @override
  State<SpringTooltip> createState() => _SpringTooltipState();
}

class _SpringTooltipState extends State<SpringTooltip> {
  final OverlayPortalController _portal = OverlayPortalController();
  final LayerLink _link = LayerLink();
  Timer? _timer;
  bool _shown = false;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _show({bool stay = false}) {
    _timer?.cancel();
    _portal.show();
    setState(() => _shown = true);
    if (!stay) _timer = Timer(widget.duration, _hide);
  }

  void _hide() {
    _timer?.cancel();
    if (!_shown || !mounted) return;
    setState(() => _shown = false);
    // Leaves the overlay once the exit has finished.
    _timer = Timer(const Duration(milliseconds: 260), _portal.hide);
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final anchor = widget.below ? Alignment.bottomCenter : Alignment.topCenter;
    return Semantics(
      tooltip: widget.message,
      child: CompositedTransformTarget(
        link: _link,
        child: OverlayPortal(
          controller: _portal,
          overlayChildBuilder: (context) => Align(
            alignment: Alignment.topLeft,
            child: CompositedTransformFollower(
              link: _link,
              targetAnchor: anchor,
              followerAnchor: -anchor,
              showWhenUnlinked: false,
              child: IgnorePointer(
                child: ExcludeSemantics(
                  child: SpringBuilder(
                    from: 0,
                    value: _shown ? 1 : 0,
                    spring: _shown ? theme.bouncy : theme.snappy,
                    builder: (context, t, child) => Opacity(
                      opacity: t.clamp(0.0, 1.0),
                      child: Transform.scale(
                        scale: 0.6 + 0.4 * t,
                        alignment: -anchor,
                        child: child,
                      ),
                    ),
                    child: CustomPaint(
                      painter: _BubblePainter(theme.onSurface, widget.below),
                      child: Container(
                        constraints: const BoxConstraints(maxWidth: 240),
                        margin: EdgeInsets.only(
                          top: widget.below ? 8 : 0,
                          bottom: widget.below ? 0 : 8,
                        ),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 9,
                        ),
                        child: Text(
                          widget.message,
                          style: DefaultTextStyle.of(this.context).style.merge(
                            TextStyle(
                              color: theme.surface,
                              fontSize: 14,
                              height: 1.35,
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
          child: MouseRegion(
            onEnter: (_) => _show(stay: true),
            onExit: (_) => _hide(),
            child: FocusableActionDetector(
              onShowFocusHighlight: (focused) =>
                  focused ? _show(stay: true) : _hide(),
              shortcuts: const {
                SingleActivator(LogicalKeyboardKey.escape): DismissIntent(),
              },
              actions: {
                DismissIntent: CallbackAction<DismissIntent>(
                  onInvoke: (_) => _hide(),
                ),
              },
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                excludeFromSemantics: true,
                onTap: _show,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(
                    minWidth: 44,
                    minHeight: 44,
                  ),
                  child: Center(
                    widthFactor: 1,
                    heightFactor: 1,
                    child: widget.child,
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

class _BubblePainter extends CustomPainter {
  const _BubblePainter(this.color, this.below);

  final Color color;
  final bool below;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = color;
    final box = below
        ? Rect.fromLTRB(0, 8, size.width, size.height)
        : Rect.fromLTRB(0, 0, size.width, size.height - 8);
    canvas.drawRRect(
      RRect.fromRectAndRadius(box, const Radius.circular(12)),
      paint,
    );
    final base = below ? 9.0 : size.height - 9;
    final tip = below ? 1.0 : size.height - 1;
    canvas.drawPath(
      Path()
        ..moveTo(size.width / 2 - 7, base)
        ..lineTo(size.width / 2, tip)
        ..lineTo(size.width / 2 + 7, base)
        ..close(),
      paint,
    );
  }

  @override
  bool shouldRepaint(_BubblePainter old) =>
      old.color != color || old.below != below;
}
