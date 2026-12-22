// ---nihi
// title: Signature Pad
// description: Draws ink that gets thinner as the finger moves faster, with undo and clear.
// category: inputs
// tags: signature, draw, sign, ink, canvas, contract, delivery
// use: Signing for a delivery, a contract or a form.
// avoid: The signature is only decoration. A checkbox is easier for everyone.
// a11y: Drawing can't be done with a screen reader, so offer typing a name as well.
// motion: Ink width follows the speed of the finger.
// ---

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_icon_button.dart';

/// Holds the strokes of a [SignaturePad].
///
/// Points are stored from 0 to 1 of the pad's width, so a signature can be
/// redrawn at any size.
class SignatureController extends ChangeNotifier {
  final List<List<Offset>> _strokes = [];

  /// The finished and current strokes.
  List<List<Offset>> get strokes => List.unmodifiable(_strokes);

  /// Whether nothing was drawn.
  bool get isEmpty => _strokes.isEmpty;

  void _begin(Offset point) {
    _strokes.add([point]);
    notifyListeners();
  }

  void _extend(Offset point) {
    _strokes.last.add(point);
    notifyListeners();
  }

  /// Removes the last stroke.
  void undo() {
    if (_strokes.isEmpty) return;
    _strokes.removeLast();
    notifyListeners();
  }

  /// Removes everything.
  void clear() {
    _strokes.clear();
    notifyListeners();
  }
}

/// An area to sign in.
///
/// ```dart
/// SignaturePad(controller: signature)
/// ```
class SignaturePad extends StatelessWidget {
  /// Creates a signature pad.
  const SignaturePad({
    super.key,
    required this.controller,
    this.height = 190,
    this.hint = 'Sign here',
  });

  /// Holds what was drawn.
  final SignatureController controller;

  /// Height of the pad.
  final double height;

  /// Shown while the pad is empty.
  final String hint;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        return Container(
          height: height,
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: theme.surface,
            borderRadius: BorderRadius.circular(theme.radiusMedium),
            border: Border.all(color: theme.line),
          ),
          child: ListenableBuilder(
            listenable: controller,
            builder: (context, _) => Stack(
              children: [
                Positioned(
                  left: 24,
                  right: 24,
                  bottom: 48,
                  child: Container(height: 1.5, color: theme.line),
                ),
                if (controller.isEmpty)
                  Positioned(
                    left: 24,
                    right: 110,
                    bottom: 14,
                    child: Text(
                      hint,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(color: theme.muted, fontSize: 15),
                    ),
                  ),
                Positioned.fill(
                  child: Semantics(
                    label: hint,
                    value: controller.isEmpty ? 'Empty' : 'Signed',
                    // Claims the finger at once, so a page never scrolls away
                    // under a signature.
                    child: RawGestureDetector(
                      excludeFromSemantics: true,
                      gestures: {
                        EagerGestureRecognizer:
                            GestureRecognizerFactoryWithHandlers<
                              EagerGestureRecognizer
                            >(EagerGestureRecognizer.new, (_) {}),
                      },
                      child: Listener(
                        behavior: HitTestBehavior.opaque,
                        onPointerDown: (e) =>
                            controller._begin(e.localPosition / width),
                        onPointerMove: (e) =>
                            controller._extend(e.localPosition / width),
                        child: CustomPaint(
                          size: Size.infinite,
                          painter: _InkPainter(controller, theme.onSurface),
                        ),
                      ),
                    ),
                  ),
                ),
                if (!controller.isEmpty)
                  PositionedDirectional(
                    end: 4,
                    bottom: 0,
                    child: Row(
                      children: [
                        SpringIconButton(
                          icon: Icons.undo_rounded,
                          semanticLabel: 'Undo stroke',
                          filled: false,
                          onPressed: controller.undo,
                        ),
                        SpringIconButton(
                          icon: Icons.close_rounded,
                          semanticLabel: 'Clear signature',
                          filled: false,
                          onPressed: controller.clear,
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _InkPainter extends CustomPainter {
  _InkPainter(this.controller, this.color) : super(repaint: controller);

  final SignatureController controller;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;
    for (final stroke in controller.strokes) {
      final points = [for (final point in stroke) point * size.width];
      if (points.length == 1) {
        canvas.drawCircle(points.first, 2.2, Paint()..color = color);
        continue;
      }
      var width = 3.4;
      var from = points.first;
      for (var i = 1; i < points.length; i++) {
        final speed = (points[i] - points[i - 1]).distance;
        width += ((5.2 - speed * 0.16).clamp(1.5, 4.6) - width) * 0.3;
        // Curves through the midpoints keep the line smooth.
        final to = i == points.length - 1
            ? points[i]
            : (points[i - 1] + points[i]) / 2;
        canvas.drawPath(
          Path()
            ..moveTo(from.dx, from.dy)
            ..quadraticBezierTo(
              points[i - 1].dx,
              points[i - 1].dy,
              to.dx,
              to.dy,
            ),
          paint..strokeWidth = width,
        );
        from = to;
      }
    }
  }

  @override
  bool shouldRepaint(_InkPainter old) =>
      old.controller != controller || old.color != color;
}
