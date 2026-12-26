// ---nihi
// title: Sortable Table
// description: A table whose rows glide to their new places when a column header is tapped.
// category: lists
// tags: table, data table, sort, columns, grid, leaderboard, prices
// use: Comparing a few numbers across up to about fifty rows.
// avoid: There are thousands of rows, or more than four columns on a phone.
// keys: Arrow Left or Right = Moves between column headers | Enter or Space = Sorts by the focused column
// a11y: Headers announce the sort direction, and each cell is read with its column name.
// motion: Every row springs to its new position, so the eye can follow it.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// One column of a [SortableTable].
@immutable
class TableColumnSpec<T> {
  /// Creates a column.
  const TableColumnSpec({
    required this.title,
    required this.text,
    this.sortBy,
    this.numeric = false,
    this.flex = 1,
  });

  /// The header.
  final String title;

  /// What a cell shows.
  final String Function(T row) text;

  /// What to sort by. Defaults to [text].
  final Comparable<Object?> Function(T row)? sortBy;

  /// Aligns to the end and starts sorting from the largest value.
  final bool numeric;

  /// Share of the width.
  final int flex;
}

/// Rows that can be sorted by any column.
///
/// ```dart
/// SortableTable<Team>(
///   rows: teams,
///   columns: [
///     TableColumnSpec(title: 'Team', text: (t) => t.name, flex: 2),
///     TableColumnSpec(
///       title: 'Points',
///       text: (t) => '${t.points}',
///       sortBy: (t) => t.points,
///       numeric: true,
///     ),
///   ],
/// )
/// ```
class SortableTable<T extends Object> extends StatefulWidget {
  /// Creates a table.
  const SortableTable({
    super.key,
    required this.columns,
    required this.rows,
    this.initialColumn = 0,
    this.onRowTap,
  });

  /// The columns, in reading order.
  final List<TableColumnSpec<T>> columns;

  /// The rows, in any order.
  final List<T> rows;

  /// The column it is sorted by at first.
  final int initialColumn;

  /// Called with the tapped row.
  final ValueChanged<T>? onRowTap;

  @override
  State<SortableTable<T>> createState() => _SortableTableState<T>();
}

class _SortableTableState<T extends Object> extends State<SortableTable<T>> {
  late int _column = widget.initialColumn;
  late bool _descending = widget.columns[_column].numeric;

  List<T> get _sorted {
    final column = widget.columns[_column];
    Comparable<Object?> key(T row) =>
        column.sortBy?.call(row) ?? column.text(row);
    return [...widget.rows]..sort((a, b) {
      final order = key(a).compareTo(key(b));
      return _descending ? -order : order;
    });
  }

  void _sort(int column) => setState(() {
    _descending = column == _column
        ? !_descending
        : widget.columns[column].numeric;
    _column = column;
  });

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final height = MediaQuery.textScalerOf(context).scale(16) * 1.4 + 26;
    final order = {for (final (i, row) in _sorted.indexed) row: i};
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        ArrowKeyGroup(
          axis: Axis.horizontal,
          child: Row(
            children: [
              for (final (i, column) in widget.columns.indexed)
                Expanded(flex: column.flex, child: _header(theme, i, column)),
            ],
          ),
        ),
        Divider(height: 1, color: theme.line),
        SizedBox(
          height: height * widget.rows.length,
          child: Stack(
            children: [
              for (final row in widget.rows)
                SpringBuilder(
                  key: ValueKey(row),
                  value: order[row]!.toDouble(),
                  builder: (context, at, child) => Positioned(
                    top: at * height,
                    left: 0,
                    right: 0,
                    height: height,
                    child: child!,
                  ),
                  child: _row(theme, row),
                ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _header(NiHiTheme theme, int i, TableColumnSpec<T> column) {
    final active = i == _column;
    return Pressable(
      onTap: () => _sort(i),
      semanticLabel: 'Sort by ${column.title}',
      semanticValue: active
          ? (_descending ? 'Highest first' : 'Lowest first')
          : null,
      radius: 8,
      child: Container(
        constraints: const BoxConstraints(minHeight: 46),
        padding: const EdgeInsets.symmetric(horizontal: 8),
        child: Row(
          mainAxisAlignment: column.numeric
              ? MainAxisAlignment.end
              : MainAxisAlignment.start,
          children: [
            Flexible(
              child: Text(
                column.title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: active ? theme.onSurface : theme.muted,
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
            SpringBuilder(
              value: active ? 1 : 0,
              builder: (context, shown, _) => SpringBuilder(
                value: _descending ? 0.5 : 0,
                spring: theme.bouncy,
                builder: (context, turn, _) => Transform.rotate(
                  angle: turn * 6.2832,
                  child: Icon(
                    Icons.arrow_upward_rounded,
                    size: 16 * shown.clamp(0.0, 1.0),
                    color: theme.onSurface,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _row(NiHiTheme theme, T row) {
    final cells = Container(
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: theme.line)),
      ),
      child: Row(
        children: [
          for (final column in widget.columns)
            Expanded(
              flex: column.flex,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8),
                child: Text(
                  column.text(row),
                  semanticsLabel: '${column.title}: ${column.text(row)}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textAlign: column.numeric ? TextAlign.end : TextAlign.start,
                  style: TextStyle(
                    color: theme.onSurface,
                    fontSize: 16,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
    if (widget.onRowTap == null) return MergeSemantics(child: cells);
    return Pressable(
      onTap: () => widget.onRowTap!(row),
      scale: 0.99,
      radius: 4,
      child: cells,
    );
  }
}
