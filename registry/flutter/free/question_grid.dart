// ---nihi
// title: Question Grid
// description: A grid of numbered cells for jumping between questions, showing which are answered, flagged and current. The current cell springs up as you move.
// category: navigation
// tags: quiz, exam, test, question, navigator, jump, grid, answered, flag, progress
// use: Tests, quizzes and long forms where people jump back to a question they skipped or flagged.
// avoid: Fewer than about 5 steps. Use Step Indicator or Page Dots instead.
// keys: Arrow keys = Move between questions | Home or End = First or last question | Tab = Moves into and out of the grid | Enter or Space = Opens the focused question
// a11y: Each cell reads its number and state, like "Question 3, answered, flagged", and the current one is selected.
// motion: The current cell grows a little on a bouncy spring, and the previous one settles back.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// Numbered cells for [count] questions.
///
/// ```dart
/// QuestionGrid(
///   count: 40,
///   current: index,
///   answered: answered,
///   flagged: flagged,
///   onSelected: (i) => setState(() => index = i),
/// )
/// ```
class QuestionGrid extends StatelessWidget {
  /// Creates a question grid.
  const QuestionGrid({
    super.key,
    required this.count,
    required this.current,
    required this.onSelected,
    this.answered = const {},
    this.flagged = const {},
    this.cellSize = 48,
    this.label = 'Question',
  });

  /// How many questions there are.
  final int count;

  /// Index of the question on screen, from 0.
  final int current;

  /// Called with the index of the tapped cell.
  final ValueChanged<int> onSelected;

  /// Indexes of answered questions, drawn filled.
  final Set<int> answered;

  /// Indexes of flagged questions, marked with a dot.
  final Set<int> flagged;

  /// Smallest cell side. Cells stretch to fill each row. At least 44.
  final double cellSize;

  /// Word read before each number by screen readers.
  final String label;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    const gap = 8.0;
    return LayoutBuilder(
      builder: (context, box) {
        final width = box.maxWidth.isFinite
            ? box.maxWidth
            : 10 * (cellSize + gap);
        final columns = ((width + gap) / (cellSize + gap)).floor().clamp(
          1,
          1000,
        );
        final side = ((width - gap * (columns - 1)) / columns).clamp(
          44.0,
          double.infinity,
        );
        final scale = MediaQuery.textScalerOf(context);
        return ArrowKeyGroup(
          child: Wrap(
            spacing: gap,
            runSpacing: gap,
            children: [
              for (var i = 0; i < count; i++)
                _Cell(
                  key: ValueKey(i),
                  number: i + 1,
                  side: side,
                  current: i == current,
                  answered: answered.contains(i),
                  flagged: flagged.contains(i),
                  label: label,
                  theme: theme,
                  fontSize: scale.scale(15).clamp(15, side * 0.42),
                  onTap: () => onSelected(i),
                ),
            ],
          ),
        );
      },
    );
  }
}

class _Cell extends StatelessWidget {
  const _Cell({
    super.key,
    required this.number,
    required this.side,
    required this.current,
    required this.answered,
    required this.flagged,
    required this.label,
    required this.theme,
    required this.fontSize,
    required this.onTap,
  });

  final int number;
  final double side;
  final bool current;
  final bool answered;
  final bool flagged;
  final String label;
  final NiHiTheme theme;
  final double fontSize;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final fill = current
        ? theme.accent
        : answered
        ? theme.onSurface.withValues(alpha: 0.14)
        : null;
    final ink = current ? theme.onAccent : theme.onSurface;
    final state = [
      if (answered) 'answered' else 'not answered',
      if (flagged) 'flagged',
    ];
    return SpringBuilder(
      value: current ? 1 : 0,
      spring: theme.bouncy,
      builder: (context, t, child) =>
          Transform.scale(scale: 1 + 0.08 * t, child: child),
      child: Pressable(
        onTap: onTap,
        semanticLabel: '$label $number, ${state.join(', ')}',
        selected: current,
        radius: theme.radiusSmall,
        child: Container(
          width: side,
          height: side,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: fill,
            borderRadius: BorderRadius.circular(theme.radiusSmall),
            border: fill == null ? Border.all(color: theme.track) : null,
          ),
          child: Stack(
            fit: StackFit.expand,
            alignment: Alignment.center,
            children: [
              Center(
                child: Text(
                  '$number',
                  textScaler: TextScaler.noScaling,
                  style: TextStyle(
                    color: ink,
                    fontSize: fontSize,
                    fontWeight: answered || current
                        ? FontWeight.w700
                        : FontWeight.w500,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
              ),
              if (flagged)
                PositionedDirectional(
                  top: 6,
                  end: 6,
                  child: Container(
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      color: current ? theme.onAccent : theme.warning,
                      shape: BoxShape.circle,
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
