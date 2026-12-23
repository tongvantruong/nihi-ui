// ---nihi
// title: Todo Item
// description: A task row whose text is struck through by a line that draws itself when the task is done.
// category: selection
// tags: todo, task, checklist, strikethrough, done, list
// use: Tasks, shopping lists and onboarding checklists.
// avoid: The rows are settings rather than things to finish. Use Spring Checkbox.
// keys: Space or Enter = Marks the task as done or not done
// motion: The circle fills, then the line runs through every line of the text.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// A task that can be ticked off.
///
/// ```dart
/// TodoItem(
///   text: 'Book the train',
///   done: done,
///   onChanged: (value) => setState(() => done = value),
/// )
/// ```
class TodoItem extends StatelessWidget {
  /// Creates a task row.
  const TodoItem({
    super.key,
    required this.text,
    required this.done,
    required this.onChanged,
  });

  /// The task.
  final String text;

  /// Whether it is finished.
  final bool done;

  /// Called with the requested state.
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final style = DefaultTextStyle.of(
      context,
    ).style.merge(const TextStyle(fontSize: 17, height: 1.4));
    return Pressable(
      onTap: () => onChanged(!done),
      semanticLabel: text,
      checked: done,
      radius: theme.radiusSmall,
      scale: 0.98,
      haptics: true,
      child: SpringBuilder(
        value: done ? 1 : 0,
        builder: (context, t, _) {
          final on = t.clamp(0.0, 1.0);
          return Container(
            constraints: const BoxConstraints(minHeight: 48),
            padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 4),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 14,
              children: [
                Container(
                  width: 24,
                  height: 24,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: theme.accent.withValues(alpha: on),
                    border: Border.all(
                      color: Color.lerp(theme.track, theme.accent, on)!,
                      width: 2,
                    ),
                  ),
                  child: Transform.scale(
                    scale: on,
                    child: Icon(
                      Icons.check_rounded,
                      size: 16,
                      color: theme.onAccent,
                    ),
                  ),
                ),
                Expanded(
                  child: CustomPaint(
                    foregroundPainter: _StrikePainter(
                      t: on,
                      text: text,
                      style: style,
                      color: theme.muted,
                      scaler: MediaQuery.textScalerOf(context),
                      direction: Directionality.of(context),
                    ),
                    child: Text(
                      text,
                      style: style.copyWith(
                        color: Color.lerp(theme.onSurface, theme.muted, on),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _StrikePainter extends CustomPainter {
  const _StrikePainter({
    required this.t,
    required this.text,
    required this.style,
    required this.color,
    required this.scaler,
    required this.direction,
  });

  final double t;
  final String text;
  final TextStyle style;
  final Color color;
  final TextScaler scaler;
  final TextDirection direction;

  @override
  void paint(Canvas canvas, Size size) {
    if (t == 0) return;
    final painter = TextPainter(
      text: TextSpan(text: text, style: style),
      textScaler: scaler,
      textDirection: direction,
    )..layout(maxWidth: size.width);
    final lines = painter.computeLineMetrics();
    var left = lines.fold(0.0, (sum, line) => sum + line.width) * t;
    final paint = Paint()
      ..color = color
      ..strokeWidth = 1.8
      ..strokeCap = StrokeCap.round;
    for (final line in lines) {
      if (left <= 0) break;
      final width = left < line.width ? left : line.width;
      left -= line.width;
      final y = line.baseline - line.ascent * 0.3;
      final start = direction == TextDirection.ltr
          ? line.left
          : line.left + line.width;
      final end = direction == TextDirection.ltr
          ? start + width
          : start - width;
      canvas.drawLine(Offset(start, y), Offset(end, y), paint);
    }
    painter.dispose();
  }

  @override
  bool shouldRepaint(_StrikePainter old) =>
      old.t != t || old.text != text || old.color != color;
}
