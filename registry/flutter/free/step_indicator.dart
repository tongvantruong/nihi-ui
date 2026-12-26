// ---nihi
// title: Step Indicator
// description: Named steps joined by a line that fills as each one is finished and ticked off.
// category: navigation
// tags: stepper, steps, progress, checkout, wizard, onboarding, order status
// use: A checkout or sign-up with three to five named steps.
// avoid: The amount of work left can't be counted in steps. Use Progress Bar.
// keys: Arrow Left or Right = Moves between steps | Tab = Moves into and out of the steps | Enter or Space = Goes back to a done step
// a11y: Each step is read with its state, such as "Payment, current step".
// motion: The line fills first, then the next circle.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// Shows how far along a series of steps is.
///
/// ```dart
/// StepIndicator(
///   steps: const ['Cart', 'Address', 'Payment'],
///   current: step,
///   onStepTapped: (value) => setState(() => step = value),
/// )
/// ```
class StepIndicator extends StatelessWidget {
  /// Creates an indicator.
  const StepIndicator({
    super.key,
    required this.steps,
    required this.current,
    this.onStepTapped,
  });

  /// Names of the steps.
  final List<String> steps;

  /// The step being done. Pass the number of steps when all are finished.
  final int current;

  /// Called with a finished step that was tapped. Null disables going back.
  final ValueChanged<int>? onStepTapped;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return SpringBuilder(
      value: current.toDouble(),
      builder: (context, at, _) => ArrowKeyGroup(
        axis: Axis.horizontal,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (final (i, step) in steps.indexed)
              Expanded(child: _step(theme, i, step, at)),
          ],
        ),
      ),
    );
  }

  Widget _step(NiHiTheme theme, int i, String step, double at) {
    final reached = (at - i + 1).clamp(0.0, 1.0);
    final done = (at - i).clamp(0.0, 1.0);
    Widget line(double filled, bool visible) => Expanded(
      child: Container(
        height: 3,
        color: visible ? theme.fill : null,
        alignment: AlignmentDirectional.centerStart,
        child: visible
            ? FractionallySizedBox(
                widthFactor: filled.clamp(0.0, 1.0),
                heightFactor: 1,
                child: ColoredBox(color: theme.accent),
              )
            : null,
      ),
    );
    final state = i < current
        ? 'finished'
        : i == current
        ? 'current step'
        : 'not started';
    return Pressable(
      onTap: i < current && onStepTapped != null
          ? () => onStepTapped!(i)
          : null,
      semanticLabel: '$step, $state',
      radius: 12,
      child: Column(
        spacing: 8,
        children: [
          Row(
            children: [
              line(at * 2 - i * 2 + 1, i > 0),
              Container(
                width: 32,
                height: 32,
                alignment: Alignment.center,
                margin: const EdgeInsets.symmetric(horizontal: 4),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Color.lerp(theme.fill, theme.accent, reached),
                ),
                child: done > 0.5
                    ? Transform.scale(
                        scale: done,
                        child: Icon(
                          Icons.check_rounded,
                          size: 19,
                          color: theme.onAccent,
                        ),
                      )
                    : Text(
                        '${i + 1}',
                        textScaler: TextScaler.noScaling,
                        style: TextStyle(
                          color: Color.lerp(
                            theme.muted,
                            theme.onAccent,
                            reached,
                          ),
                          fontWeight: FontWeight.w600,
                        ),
                      ),
              ),
              line(at * 2 - i * 2, i < steps.length - 1),
            ],
          ),
          Text(
            step,
            textAlign: TextAlign.center,
            style: TextStyle(
              color: i == current ? theme.onSurface : theme.muted,
              fontSize: 14,
              fontWeight: i == current ? FontWeight.w600 : FontWeight.w400,
            ),
          ),
        ],
      ),
    );
  }
}
