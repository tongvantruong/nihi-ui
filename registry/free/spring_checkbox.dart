// ---nihi
// title: Spring Checkbox
// description: A checkbox whose mark draws itself, with a label, an optional description and a mixed state.
// category: selection
// tags: checkbox, check, form, terms, multi select, indeterminate
// use: People can pick several options, or agree to something before continuing.
// avoid: The change applies right away. Use Tactile Switch. | Only one option can be picked. Use Spring Radio Group.
// keys: Space or Enter = Checks or unchecks
// a11y: The whole row is the tap target, and the label is read with the state.
// motion: The box fills with a bounce while the mark is drawn from left to right.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// A labeled checkbox.
///
/// ```dart
/// SpringCheckbox(
///   value: accepted,
///   label: 'I accept the terms',
///   onChanged: (value) => setState(() => accepted = value),
/// )
/// ```
class SpringCheckbox extends StatelessWidget {
  /// Creates a checkbox. Pass a null [onChanged] to disable it.
  const SpringCheckbox({
    super.key,
    required this.value,
    required this.label,
    required this.onChanged,
    this.description,
  });

  /// Whether it is checked. Null draws a dash, for a partly checked group.
  final bool? value;

  /// The text beside the box.
  final String label;

  /// Smaller text under the label.
  final String? description;

  /// Called with the requested value. A mixed box asks to be checked.
  final ValueChanged<bool>? onChanged;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Pressable(
      onTap: onChanged == null ? null : () => onChanged!(!(value ?? false)),
      semanticLabel: description == null ? label : '$label, $description',
      checked: value ?? false,
      semanticValue: value == null ? 'Partly checked' : null,
      scale: 0.98,
      radius: theme.radiusSmall,
      haptics: true,
      child: Opacity(
        opacity: onChanged == null ? 0.45 : 1,
        child: Container(
          constraints: const BoxConstraints(minHeight: 48),
          padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 4),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 14,
            children: [
              SpringBuilder(
                value: value == false ? 0 : 1,
                spring: theme.bouncy,
                builder: (context, t, _) => CustomPaint(
                  size: const Size.square(26),
                  painter: _BoxPainter(t, value == null, theme),
                ),
              ),
              Flexible(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 2,
                  children: [
                    Text(
                      label,
                      style: TextStyle(
                        color: theme.onSurface,
                        fontSize: 16,
                        height: 1.5,
                      ),
                    ),
                    if (description != null)
                      Text(
                        description!,
                        style: TextStyle(color: theme.muted, fontSize: 14),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _BoxPainter extends CustomPainter {
  const _BoxPainter(this.t, this.mixed, this.theme);

  final double t;
  final bool mixed;
  final NiHiTheme theme;

  @override
  void paint(Canvas canvas, Size size) {
    final shown = t.clamp(0.0, 1.0);
    final box = RRect.fromRectAndRadius(
      Offset.zero & size,
      const Radius.circular(8),
    ).deflate(1);
    canvas.drawRRect(
      box,
      Paint()
        ..color = theme.track
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );
    canvas.save();
    canvas.translate(size.width / 2, size.height / 2);
    canvas.scale(0.5 + 0.5 * t);
    canvas.translate(-size.width / 2, -size.height / 2);
    canvas.drawRRect(
      box.inflate(1),
      Paint()..color = theme.accent.withValues(alpha: shown),
    );
    canvas.restore();
    final mark = Path();
    if (mixed) {
      mark
        ..moveTo(8, 13)
        ..lineTo(18, 13);
    } else {
      mark
        ..moveTo(7.5, 13.5)
        ..lineTo(11.5, 17.5)
        ..lineTo(18.8, 9.5);
    }
    for (final metric in mark.computeMetrics()) {
      canvas.drawPath(
        metric.extractPath(0, metric.length * shown),
        Paint()
          ..color = theme.onAccent.withValues(alpha: shown)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.6
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round,
      );
    }
  }

  @override
  bool shouldRepaint(_BoxPainter old) =>
      old.t != t || old.mixed != mixed || old.theme != theme;
}
