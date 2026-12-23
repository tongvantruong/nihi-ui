// ---nihi
// title: Ticket Stub
// description: A cinema ticket with punched notches and a perforated stub that tears off with a drag, like at the door.
// category: display
// tags: ticket, movie, cinema, event, boarding pass, stub, tear, booking, letterboxd
// use: A booked movie, concert or event ticket, and checking it in.
// avoid: The ticket needs a scannable code first. Show the code plainly.
// a11y: The stub is a button that says what tearing does. The ticket is read as one block.
// motion: The stub follows the finger along the perforation, then falls away with a spin, or snaps back.
// ---

import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// A ticket made of [body] and a [stub] that can be torn off.
///
/// ```dart
/// TicketStub(
///   body: MovieDetails(movie),
///   stub: const Text('ROW F · 12'),
///   onTorn: () => checkIn(ticket),
/// )
/// ```
class TicketStub extends StatefulWidget {
  /// Creates a ticket.
  const TicketStub({
    super.key,
    required this.body,
    required this.stub,
    this.onTorn,
    this.tearLabel = 'Tear off the stub to check in',
    this.color = const Color(0xFFF6EFE3),
    this.stubColor = const Color(0xFFE8A33D),
    this.stubWidth = 88,
    this.height = 150,
  });

  /// The main part of the ticket.
  final Widget body;

  /// What is printed on the stub.
  final Widget stub;

  /// Called once, when the stub comes off. Leave it out to keep it attached.
  final VoidCallback? onTorn;

  /// What screen readers say about the stub.
  final String tearLabel;

  /// Color of the paper.
  final Color color;

  /// Color of the stub.
  final Color stubColor;

  /// Width of the stub.
  final double stubWidth;

  /// Height of the ticket.
  final double height;

  @override
  State<TicketStub> createState() => _TicketStubState();
}

class _TicketStubState extends State<TicketStub>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pull;
  bool _torn = false;

  @override
  void initState() {
    super.initState();
    _pull = AnimationController.unbounded(vsync: this);
  }

  @override
  void dispose() {
    _pull.dispose();
    super.dispose();
  }

  void _tear() {
    if (_torn || widget.onTorn == null) return;
    final theme = NiHiTheme.of(context);
    if (theme.haptics) unawaited(HapticFeedback.mediumImpact());
    setState(() => _torn = true);
    _pull.springTo(
      3,
      theme.smooth,
      animate: !MediaQuery.disableAnimationsOf(context),
    );
    widget.onTorn!();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final canTear = widget.onTorn != null && !_torn;
    const ink = Color(0xFF2A2420);
    // Grows past [height] when the text needs it, at large text sizes.
    return ConstrainedBox(
      constraints: BoxConstraints(minHeight: widget.height),
      child: IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: Semantics(
                container: true,
                child: CustomPaint(
                  painter: _PaperPainter(
                    color: widget.color,
                    notches: const [false, true],
                  ),
                  child: DefaultTextStyle.merge(
                    style: const TextStyle(color: ink),
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(20, 16, 18, 16),
                      child: widget.body,
                    ),
                  ),
                ),
              ),
            ),
            SizedBox(
              width: widget.stubWidth,
              child: Semantics(
                button: canTear,
                label: canTear ? widget.tearLabel : null,
                onTap: canTear ? _tear : null,
                child: GestureDetector(
                  excludeFromSemantics: true,
                  onHorizontalDragUpdate: canTear
                      ? (d) => _pull.value = math.max(
                          0,
                          _pull.value + d.delta.dx / widget.stubWidth,
                        )
                      : null,
                  onHorizontalDragEnd: canTear
                      ? (d) {
                          if (_pull.value > 0.45 ||
                              d.velocity.pixelsPerSecond.dx > 500) {
                            _tear();
                          } else {
                            _pull.springTo(0, theme.bouncy);
                          }
                        }
                      : null,
                  child: AnimatedBuilder(
                    animation: _pull,
                    builder: (context, child) {
                      final t = _pull.value;
                      return Transform.translate(
                        offset: Offset(
                          t * widget.stubWidth * 0.5,
                          _torn ? t * t * 40 : 0,
                        ),
                        child: Transform.rotate(
                          alignment: Alignment.topLeft,
                          angle: t * (_torn ? 0.5 : 0.18),
                          child: Opacity(
                            opacity: (1.6 - t / 2).clamp(0.0, 1.0),
                            child: child,
                          ),
                        ),
                      );
                    },
                    child: CustomPaint(
                      painter: _PaperPainter(
                        color: widget.stubColor,
                        notches: const [true, false],
                        perforated: true,
                      ),
                      child: DefaultTextStyle.merge(
                        style: const TextStyle(
                          color: ink,
                          fontWeight: FontWeight.w700,
                        ),
                        textAlign: TextAlign.center,
                        child: Center(
                          child: Padding(
                            padding: const EdgeInsets.all(10),
                            child: RotatedBox(
                              quarterTurns: 3,
                              child: widget.stub,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Paper with rounded corners, half-circle notches on the sides marked in
/// [notches] (left, right), and a dotted tear line on the left.
class _PaperPainter extends CustomPainter {
  const _PaperPainter({
    required this.color,
    required this.notches,
    this.perforated = false,
  });

  final Color color;
  final List<bool> notches;
  final bool perforated;

  @override
  void paint(Canvas canvas, Size size) {
    const r = 10.0, notch = 11.0;
    final rect = Offset.zero & size;
    var paper = Path()
      ..addRRect(RRect.fromRectAndRadius(rect, const Radius.circular(r)));
    for (final (i, cut) in notches.indexed) {
      if (!cut) continue;
      final x = i == 0 ? 0.0 : size.width;
      final holes = Path()
        ..addOval(Rect.fromCircle(center: Offset(x, 0), radius: notch))
        ..addOval(
          Rect.fromCircle(center: Offset(x, size.height), radius: notch),
        );
      paper = Path.combine(PathOperation.difference, paper, holes);
    }
    canvas.drawShadow(paper, const Color(0xFF000000), 4, false);
    canvas.drawPath(
      paper,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Color.lerp(color, const Color(0xFFFFFFFF), 0.2)!,
            color,
            Color.lerp(color, const Color(0xFF000000), 0.08)!,
          ],
        ).createShader(rect),
    );
    if (!perforated) return;
    final dot = Paint()..color = const Color(0x55000000);
    for (var y = notch + 6; y < size.height - notch - 4; y += 9) {
      canvas.drawCircle(Offset(1.5, y), 1.6, dot);
    }
  }

  @override
  bool shouldRepaint(_PaperPainter old) =>
      old.color != color || old.perforated != perforated;
}
