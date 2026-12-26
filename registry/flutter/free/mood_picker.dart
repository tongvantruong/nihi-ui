// ---nihi
// title: Mood Picker
// description: Five drawn faces from awful to great, where the picked one grows and its mouth bends into place.
// category: selection
// tags: mood, emoji, feedback, survey, satisfaction, faces, nps
// use: Asking how something felt, such as after support or a workout.
// avoid: You need an exact score. Use Star Rating.
// keys: Arrow Left or Right = Picks the next or previous face | Tab = Moves into and out of the faces | Space or Enter = Picks the focused face
// a11y: Each face has a word, and the picked word is also shown under the row.
// motion: The picked face grows while its neighbors make room.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// A row of faces to pick a mood from.
///
/// ```dart
/// MoodPicker(
///   value: mood,
///   onChanged: (value) => setState(() => mood = value),
/// )
/// ```
class MoodPicker extends StatelessWidget {
  /// Creates a mood picker.
  const MoodPicker({
    super.key,
    required this.value,
    required this.onChanged,
    this.labels = const ['Awful', 'Bad', 'Okay', 'Good', 'Great'],
  });

  /// Index of the picked face, from worst to best. Null picks none.
  final int? value;

  /// Called with the index of the requested face.
  final ValueChanged<int> onChanged;

  /// One word per face, from worst to best.
  final List<String> labels;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Column(
      mainAxisSize: MainAxisSize.min,
      spacing: 14,
      children: [
        ArrowKeyGroup(
          axis: Axis.horizontal,
          selectOnMove: true,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              for (final (i, label) in labels.indexed)
                Flexible(
                  child: Pressable(
                    onTap: () => onChanged(i),
                    semanticLabel: label,
                    checked: i == value,
                    inGroup: true,
                    radius: 32,
                    haptics: true,
                    child: SpringBuilder(
                      value: i == value ? 1 : 0,
                      spring: theme.bouncy,
                      builder: (context, t, _) => CustomPaint(
                        size: const Size(64, 72),
                        painter: _FacePainter(
                          t: t,
                          smile: labels.length < 2
                              ? 1
                              : i / (labels.length - 1) * 2 - 1,
                          theme: theme,
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
        ExcludeSemantics(
          child: Text(
            value == null ? ' ' : labels[value!],
            style: TextStyle(
              color: theme.onSurface,
              fontSize: 17,
              fontWeight: FontWeight.w500,
            ),
          ),
        ),
      ],
    );
  }
}

class _FacePainter extends CustomPainter {
  const _FacePainter({
    required this.t,
    required this.smile,
    required this.theme,
  });

  final double t;

  /// -1 is the saddest face, 1 the happiest.
  final double smile;
  final NiHiTheme theme;

  @override
  void paint(Canvas canvas, Size size) {
    final on = t.clamp(0.0, 1.0);
    final center = size.center(Offset.zero);
    final radius = (19 + 9 * t) * (size.width / 64).clamp(0.0, 1.0);
    canvas.drawCircle(
      center,
      radius,
      Paint()..color = Color.lerp(theme.fill, theme.accent, on)!,
    );
    final ink = Paint()
      ..color = Color.lerp(theme.onSurface, theme.onAccent, on)!
      ..strokeWidth = radius * 0.13
      ..strokeCap = StrokeCap.round;
    for (final side in [-1.0, 1.0]) {
      canvas.drawCircle(
        center + Offset(side * radius * 0.36, -radius * 0.18),
        radius * 0.1,
        ink,
      );
    }
    final bend = smile * radius * 0.42 * (0.6 + 0.4 * t);
    final y = center.dy + radius * 0.4 - bend * 0.35;
    canvas.drawPath(
      Path()
        ..moveTo(center.dx - radius * 0.42, y)
        ..quadraticBezierTo(
          center.dx,
          y + bend * 1.6,
          center.dx + radius * 0.42,
          y,
        ),
      ink..style = PaintingStyle.stroke,
    );
  }

  @override
  bool shouldRepaint(_FacePainter old) =>
      old.t != t || old.smile != smile || old.theme != theme;
}
