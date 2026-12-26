// ---nihi
// title: Spring Radio Group
// description: A list of options where one can be picked and the dot slides from the old choice to the new one.
// category: selection
// tags: radio, radio button, single choice, options, form, settings
// use: Two to six options that people should see before choosing.
// avoid: There are more than six options. Use Morph Select. | Each option needs a price or picture. Use Radio Cards.
// keys: Arrow Up or Down = Picks the next or previous option | Tab = Moves into and out of the group | Space or Enter = Picks the focused option
// motion: The dot leaves in the direction of the new choice and arrives from the old one.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// One option of a [SpringRadioGroup].
@immutable
class RadioOption<T> {
  /// Creates an option.
  const RadioOption({
    required this.value,
    required this.label,
    this.description,
  });

  /// What the option stands for.
  final T value;

  /// The text beside the dot.
  final String label;

  /// Smaller text under the label.
  final String? description;
}

/// Options where one can be picked.
///
/// ```dart
/// SpringRadioGroup<Quality>(
///   value: quality,
///   onChanged: (value) => setState(() => quality = value),
///   options: const [
///     RadioOption(value: Quality.high, label: 'High'),
///     RadioOption(value: Quality.low, label: 'Data saver'),
///   ],
/// )
/// ```
class SpringRadioGroup<T> extends StatelessWidget {
  /// Creates a group. Pass a null [onChanged] to disable it.
  const SpringRadioGroup({
    super.key,
    required this.options,
    required this.value,
    required this.onChanged,
  });

  /// The options, in reading order.
  final List<RadioOption<T>> options;

  /// The picked value. Null picks nothing.
  final T? value;

  /// Called with the requested value.
  final ValueChanged<T>? onChanged;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final picked = options.indexWhere((option) => option.value == value);
    return ArrowKeyGroup(
      axis: Axis.vertical,
      selectOnMove: onChanged != null,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final (i, option) in options.indexed)
            Pressable(
              onTap: onChanged == null ? null : () => onChanged!(option.value),
              semanticLabel: option.description == null
                  ? option.label
                  : '${option.label}, ${option.description}',
              checked: i == picked,
              inGroup: true,
              radius: theme.radiusSmall,
              scale: 0.98,
              haptics: true,
              child: Container(
                constraints: const BoxConstraints(minHeight: 48),
                padding: const EdgeInsets.symmetric(
                  vertical: 11,
                  horizontal: 4,
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 14,
                  children: [
                    SpringBuilder(
                      // -1 above the ring, 0 inside it, 1 below it.
                      value: (picked - i).clamp(-1, 1).toDouble(),
                      spring: theme.smooth,
                      builder: (context, at, _) => CustomPaint(
                        size: const Size.square(26),
                        painter: _RingPainter(at, picked >= 0, theme),
                      ),
                    ),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        spacing: 2,
                        children: [
                          Text(
                            option.label,
                            style: TextStyle(
                              color: theme.onSurface,
                              fontSize: 16,
                              height: 1.5,
                            ),
                          ),
                          if (option.description != null)
                            Text(
                              option.description!,
                              style: TextStyle(
                                color: theme.muted,
                                fontSize: 14,
                              ),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  const _RingPainter(this.at, this.visible, this.theme);

  final double at;
  final bool visible;
  final NiHiTheme theme;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final near = visible ? (1 - at.abs()).clamp(0.0, 1.0) : 0.0;
    canvas.drawCircle(
      center,
      12,
      Paint()
        ..color = Color.lerp(theme.track, theme.accent, near)!
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2 + near,
    );
    if (near == 0) return;
    canvas.clipPath(
      Path()..addOval(Rect.fromCircle(center: center, radius: 11)),
    );
    canvas.drawCircle(
      center + Offset(0, at * 20),
      6,
      Paint()..color = theme.accent,
    );
  }

  @override
  bool shouldRepaint(_RingPainter old) =>
      old.at != at || old.visible != visible || old.theme != theme;
}
