// ---nihi
// title: Wheel Picker
// description: One or more rolling columns that click from item to item, for times, dates and units.
// category: inputs
// tags: wheel, picker, time, date, cupertino, scroll, alarm, duration
// use: Times, durations and other short lists that people know in order.
// avoid: The options have no natural order. Use Morph Select.
// keys: Tab = Moves between columns | Arrow Up or Down = Moves one item
// a11y: Each column is one adjustable control with its own name.
// motion: Rolls with the platform's momentum and locks onto the nearest item.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// One column of a [WheelPicker].
@immutable
class WheelColumn {
  /// Creates a column.
  const WheelColumn({
    required this.label,
    required this.items,
    required this.index,
    required this.onChanged,
  });

  /// What the column picks, read by screen readers.
  final String label;

  /// The texts, in order.
  final List<String> items;

  /// The picked item.
  final int index;

  /// Called with the index of the item that rolls into the middle.
  final ValueChanged<int> onChanged;
}

/// Rolling columns of text.
///
/// ```dart
/// WheelPicker(
///   columns: [
///     WheelColumn(
///       label: 'Hour',
///       items: [for (var h = 0; h < 24; h++) '$h'],
///       index: hour,
///       onChanged: (value) => setState(() => hour = value),
///     ),
///   ],
/// )
/// ```
class WheelPicker extends StatelessWidget {
  /// Creates a picker.
  const WheelPicker({super.key, required this.columns, this.height = 210});

  /// The columns, in reading order.
  final List<WheelColumn> columns;

  /// Total height.
  final double height;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return SizedBox(
      height: height,
      child: Stack(
        alignment: Alignment.center,
        children: [
          Container(
            height: 48,
            decoration: BoxDecoration(
              color: theme.fill,
              borderRadius: BorderRadius.circular(14),
            ),
          ),
          Row(
            children: [
              for (final column in columns) Expanded(child: _Wheel(column)),
            ],
          ),
        ],
      ),
    );
  }
}

class _Wheel extends StatefulWidget {
  const _Wheel(this.column);

  final WheelColumn column;

  @override
  State<_Wheel> createState() => _WheelState();
}

class _WheelState extends State<_Wheel> {
  late final FixedExtentScrollController _scroll = FixedExtentScrollController(
    initialItem: widget.column.index,
  );
  bool _focused = false;

  WheelColumn get _column => widget.column;

  @override
  void didUpdateWidget(_Wheel oldWidget) {
    super.didUpdateWidget(oldWidget);
    // Follow changes from outside, but never fight a finger.
    if (_scroll.hasClients &&
        !_scroll.position.isScrollingNotifier.value &&
        _scroll.selectedItem != _column.index) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _roll(_column.index);
      });
    }
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  void _roll(int index) {
    if (index < 0 || index >= _column.items.length) return;
    if (MediaQuery.disableAnimationsOf(context)) {
      _scroll.jumpToItem(index);
    } else {
      _scroll.animateToItem(
        index,
        duration: const Duration(milliseconds: 260),
        curve: Curves.easeOutBack,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final WheelColumn(:items, :index) = _column;
    final last = items.length - 1;
    return Semantics(
      slider: true,
      label: _column.label,
      value: items[index],
      increasedValue: items[index < last ? index + 1 : last],
      decreasedValue: items[index > 0 ? index - 1 : 0],
      onIncrease: () => _roll(index + 1),
      onDecrease: () => _roll(index - 1),
      excludeSemantics: true,
      child: Focus(
        onFocusChange: (focused) => setState(() => _focused = focused),
        onKeyEvent: (_, event) {
          if (event is KeyUpEvent) return KeyEventResult.ignored;
          final by = switch (event.logicalKey) {
            LogicalKeyboardKey.arrowDown => 1,
            LogicalKeyboardKey.arrowUp => -1,
            _ => 0,
          };
          if (by == 0) return KeyEventResult.ignored;
          _roll(index + by);
          return KeyEventResult.handled;
        },
        child: DecoratedBox(
          position: DecorationPosition.foreground,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: _focused
                ? Border.all(color: theme.onSurface, width: 2)
                : null,
          ),
          child: ScrollConfiguration(
            behavior: ScrollConfiguration.of(
              context,
            ).copyWith(scrollbars: false),
            child: ListWheelScrollView.useDelegate(
              controller: _scroll,
              itemExtent: 44,
              diameterRatio: 1.5,
              squeeze: 1.05,
              overAndUnderCenterOpacity: 0.45,
              physics: const FixedExtentScrollPhysics(),
              onSelectedItemChanged: (i) {
                if (theme.haptics) HapticFeedback.selectionClick();
                if (i != _column.index) _column.onChanged(i);
              },
              childDelegate: ListWheelChildListDelegate(
                children: [
                  for (final item in items)
                    Center(
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(
                          item,
                          style: TextStyle(
                            color: theme.onSurface,
                            fontSize: 22,
                            fontFeatures: const [FontFeature.tabularFigures()],
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
