// ---nihi
// title: Range Calendar
// description: Drag across days to pick a range. The highlight stretches after your finger and flows from week to week.
// category: planning
// tags: calendar, date range, date picker, booking, travel, dates, month, form
// use: Bookings, holidays and reports that need a first and a last day.
// avoid: People need one date far away, such as a birthday. Use Wheel Picker.
// keys: Arrow keys = Move by a day or week | Enter = Sets the start or end
// a11y: Each day is read with its full date and whether it is in the range.
// motion: The highlight stretches after the finger and flows between weeks.
// ---

import 'dart:math' as math;

import 'package:flutter/gestures.dart' show DragStartBehavior;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// A month in which a range of days can be picked.
///
/// Drag from the first day to the last, or tap both. With a keyboard, the
/// arrow keys move between days, Page Up and Page Down between months, and
/// Enter picks. Names and the first day of the week follow the app's locale.
///
/// ```dart
/// RangeCalendar(
///   value: stay,
///   firstDate: DateTime.now(),
///   lastDate: DateTime.now().add(const Duration(days: 365)),
///   onChanged: (range) => setState(() => stay = range),
/// )
/// ```
class RangeCalendar extends StatefulWidget {
  /// Creates a calendar.
  const RangeCalendar({
    super.key,
    required this.value,
    required this.onChanged,
    required this.firstDate,
    required this.lastDate,
    this.initialMonth,
  });

  /// The picked range, or null.
  final DateTimeRange? value;

  /// Called when a range is complete. A range can be a single day.
  final ValueChanged<DateTimeRange> onChanged;

  /// Earliest day that can be picked. The time of day is ignored.
  final DateTime firstDate;

  /// Latest day that can be picked.
  final DateTime lastDate;

  /// Month shown first. Defaults to the month of [value] or [firstDate].
  final DateTime? initialMonth;

  @override
  State<RangeCalendar> createState() => _RangeCalendarState();
}

/// Days since 1970. Unlike durations, this isn't thrown off by daylight
/// saving time.
int _dayNumber(DateTime date) =>
    DateTime.utc(date.year, date.month, date.day).millisecondsSinceEpoch ~/
    Duration.millisecondsPerDay;

DateTime _date(int day) {
  final utc = DateTime.fromMillisecondsSinceEpoch(
    day * Duration.millisecondsPerDay,
    isUtc: true,
  );
  return DateTime(utc.year, utc.month, utc.day);
}

/// Where a month's days are in its grid of six weeks.
class _Month {
  _Month(this.first, int firstWeekday)
    : start = _dayNumber(first),
      end = _dayNumber(DateTime(first.year, first.month + 1)) - 1,
      leading = (first.weekday - firstWeekday) % 7;

  /// The first of the month.
  final DateTime first;

  /// Day number of the first and the last day.
  final int start;
  final int end;

  /// Empty cells before the first day.
  final int leading;

  int get gridStart => start - leading;

  bool contains(int day) => day >= start && day <= end;
}

class _RangeCalendarState extends State<RangeCalendar>
    with TickerProviderStateMixin {
  // The ends of the highlight, as day numbers.
  late final AnimationController _start = AnimationController.unbounded(
    vsync: this,
  );
  late final AnimationController _end = AnimationController.unbounded(
    vsync: this,
  );

  /// Size of the highlight's ends, from 0 to 1.
  late final AnimationController _pop = AnimationController.unbounded(
    vsync: this,
  );

  /// Slide of the current month, from 1 (next) or -1 (previous) to 0.
  late final AnimationController _slide = AnimationController.unbounded(
    vsync: this,
  );

  late DateTime _month;
  DateTime? _previous;

  /// The first day picked, while waiting for the second.
  int? _anchor;

  /// The range being picked.
  (int, int)? _draft;

  /// Whether the pointer moved to another day since it went down.
  bool _dragged = false;

  late int _cursor;
  bool _focused = false;

  int get _first => _dayNumber(widget.firstDate);
  int get _last => _dayNumber(widget.lastDate);

  bool get _animate => !MediaQuery.disableAnimationsOf(context);

  (int, int)? get _range =>
      _draft ??
      switch (widget.value) {
        null => null,
        final value => (_dayNumber(value.start), _dayNumber(value.end)),
      };

  @override
  void initState() {
    super.initState();
    assert(_last >= _first, 'lastDate must not be before firstDate.');
    final initial =
        widget.initialMonth ?? widget.value?.start ?? widget.firstDate;
    _month = DateTime(initial.year, initial.month);
    _cursor = (_range?.$1 ?? math.max(_dayNumber(_month), _first)).clamp(
      _first,
      _last,
    );
    if (_range case (final a, final b)) {
      _start.value = a.toDouble();
      _end.value = b.toDouble();
      _pop.value = 1;
    }
  }

  @override
  void didUpdateWidget(RangeCalendar oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (_draft == null && widget.value != oldWidget.value) _follow();
  }

  @override
  void dispose() {
    _start.dispose();
    _end.dispose();
    _pop.dispose();
    _slide.dispose();
    super.dispose();
  }

  /// Sends the highlight to the current range.
  void _follow() {
    final theme = NiHiTheme.of(context);
    final range = _range;
    if (range == null) {
      _pop.springTo(0, theme.snappy, animate: _animate);
      return;
    }
    // Out of nowhere it grows in place instead of flying in.
    final fly = _animate && _pop.value > 0.1;
    _start.springTo(range.$1.toDouble(), theme.snappy, animate: fly);
    _end.springTo(range.$2.toDouble(), theme.snappy, animate: fly);
    _pop.springTo(1, theme.bouncy, animate: _animate);
  }

  void _showMonth(DateTime month) {
    if (month == _month) return;
    final from = month.isAfter(_month) ? 1.0 : -1.0;
    setState(() {
      _previous = _month;
      _month = month;
    });
    _slide
      ..value = from
      ..springTo(
        0,
        NiHiTheme.of(context).smooth,
        velocity: 0,
        animate: _animate,
      );
  }

  void _turn(int months) {
    final month = DateTime(_month.year, _month.month + months);
    _showMonth(month);
    setState(() => _cursor = _dayNumber(month).clamp(_first, _last));
  }

  bool get _hasPrevious => _dayNumber(_month) > _first;
  bool get _hasNext =>
      _dayNumber(DateTime(_month.year, _month.month + 1)) <= _last;

  void _setDraft(int a, int b) {
    final next = (math.min(a, b), math.max(a, b));
    if (next == _draft) return;
    if (NiHiTheme.of(context).haptics) HapticFeedback.selectionClick();
    setState(() => _draft = next);
    _follow();
  }

  void _finish() {
    final (a, b) = _draft!;
    setState(() {
      _draft = null;
      _anchor = null;
    });
    widget.onChanged(DateTimeRange(start: _date(a), end: _date(b)));
    // Goes back to the old range if the parent kept it.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && _draft == null) _follow();
    });
  }

  /// A tap, Enter, or a screen reader's activation.
  void _pick(int day) {
    _cursor = day;
    final anchor = _anchor;
    if (anchor == null) {
      _anchor = day;
      _setDraft(day, day);
    } else {
      _setDraft(anchor, day);
      _finish();
    }
  }

  /// The day at a position in the grid, or null.
  int? _dayAt(Offset at, Size cell, _Month month, bool rtl) {
    var column = (at.dx / cell.width).floor().clamp(0, 6);
    if (rtl) column = 6 - column;
    final row = (at.dy / cell.height).floor().clamp(0, 5);
    final day = month.gridStart + row * 7 + column;
    if (!month.contains(day) || day < _first || day > _last) return null;
    return day;
  }

  void _onPanStart(int? day) {
    _dragged = false;
    if (day == null) return;
    _cursor = day;
    _anchor = day;
    _setDraft(day, day);
  }

  void _onPanUpdate(int? day) {
    final anchor = _anchor;
    if (day == null || anchor == null) return;
    if (day != anchor) _dragged = true;
    _cursor = day;
    _setDraft(anchor, day);
  }

  void _onPanEnd() {
    // Without reaching another day it counts as the first of two taps.
    if (_dragged && _draft != null) _finish();
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is KeyUpEvent) return KeyEventResult.ignored;
    final forward = Directionality.of(context) == TextDirection.rtl ? -1 : 1;
    final step = switch (event.logicalKey) {
      LogicalKeyboardKey.arrowRight => forward,
      LogicalKeyboardKey.arrowLeft => -forward,
      LogicalKeyboardKey.arrowDown => 7,
      LogicalKeyboardKey.arrowUp => -7,
      _ => 0,
    };
    if (step != 0) {
      setState(() => _cursor = (_cursor + step).clamp(_first, _last));
      final date = _date(_cursor);
      _showMonth(DateTime(date.year, date.month));
      if (_anchor case final anchor?) _setDraft(anchor, _cursor);
      return KeyEventResult.handled;
    }
    switch (event.logicalKey) {
      case LogicalKeyboardKey.enter || LogicalKeyboardKey.space:
        _pick(_cursor);
      case LogicalKeyboardKey.pageUp when _hasPrevious:
        _turn(-1);
      case LogicalKeyboardKey.pageDown when _hasNext:
        _turn(1);
      case LogicalKeyboardKey.escape when _anchor != null:
        setState(() => _draft = _anchor = null);
        _follow();
      default:
        return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  Widget _buildHeader(NiHiTheme theme, TextStyle style) {
    final words = MaterialLocalizations.of(context);
    Widget arrow(IconData icon, String label, VoidCallback? onPressed) =>
        IconButton(
          onPressed: onPressed,
          tooltip: label,
          constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
          icon: Icon(
            icon,
            color: theme.onSurface.withValues(
              alpha: onPressed == null ? 0.3 : 1,
            ),
          ),
        );
    return Row(
      children: [
        Expanded(
          child: Padding(
            padding: const EdgeInsetsDirectional.only(start: 14),
            child: Semantics(
              header: true,
              liveRegion: true,
              child: Text(
                words.formatMonthYear(_month),
                style: style.copyWith(
                  fontSize: 18,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
          ),
        ),
        arrow(
          Icons.chevron_left,
          words.previousMonthTooltip,
          _hasPrevious ? () => _turn(-1) : null,
        ),
        arrow(
          Icons.chevron_right,
          words.nextMonthTooltip,
          _hasNext ? () => _turn(1) : null,
        ),
      ],
    );
  }

  Widget _buildDay(int day, NiHiTheme theme, TextStyle style) {
    final words = MaterialLocalizations.of(context);
    final range = _range;
    final date = _date(day);
    final enabled = day >= _first && day <= _last;
    final isEnd = range != null && (day == range.$1 || day == range.$2);
    final inside = range != null && day >= range.$1 && day <= range.$2;
    final ring =
        _focused &&
        day == _cursor &&
        FocusManager.instance.highlightMode == FocusHighlightMode.traditional;
    return Semantics(
      container: true,
      button: true,
      enabled: enabled,
      selected: inside,
      label: words.formatFullDate(date),
      onTap: enabled ? () => _pick(day) : null,
      child: ExcludeSemantics(
        child: DecoratedBox(
          decoration: ring
              ? BoxDecoration(
                  borderRadius: BorderRadius.circular(theme.radiusMedium),
                  border: Border.all(
                    color: isEnd ? theme.onAccent : theme.onSurface,
                    width: 2,
                    strokeAlign: isEnd ? -4 : BorderSide.strokeAlignInside,
                  ),
                )
              : const BoxDecoration(),
          child: Center(
            child: Text(
              words.formatDecimal(date.day),
              maxLines: 1,
              style: style.copyWith(
                color: isEnd
                    ? theme.onAccent
                    : theme.onSurface.withValues(alpha: enabled ? 1 : 0.35),
                fontWeight: isEnd ? FontWeight.w600 : FontWeight.w400,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildGrid(
    DateTime first,
    Size cell,
    bool rtl,
    NiHiTheme theme,
    TextStyle style,
  ) {
    final month = _Month(
      first,
      // Sunday is 0 here and 7 in DateTime.
      MaterialLocalizations.of(context).firstDayOfWeekIndex,
    );
    int? dayAt(Offset at) => _dayAt(at, cell, month, rtl);
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      excludeFromSemantics: true,
      onTapUp: (d) {
        if (dayAt(d.localPosition) case final day?) setState(() => _pick(day));
      },
      // Starts at the day that was touched, however fast the finger moves.
      dragStartBehavior: DragStartBehavior.down,
      onPanStart: (d) => _onPanStart(dayAt(d.localPosition)),
      onPanUpdate: (d) => _onPanUpdate(dayAt(d.localPosition)),
      onPanEnd: (_) => _onPanEnd(),
      child: CustomPaint(
        painter: _HighlightPainter(
          start: _start,
          end: _end,
          pop: _pop,
          month: month,
          cell: cell,
          rtl: rtl,
          band: Color.alphaBlend(
            theme.accent.withValues(alpha: 0.14),
            theme.surface,
          ),
          ends: theme.accent,
        ),
        child: Stack(
          children: [
            for (var day = month.start; day <= month.end; day++)
              PositionedDirectional(
                start: (day - month.gridStart) % 7 * cell.width,
                top: (day - month.gridStart) ~/ 7 * cell.height,
                width: cell.width,
                height: cell.height,
                child: _buildDay(day, theme, style),
              ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final words = MaterialLocalizations.of(context);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final style = DefaultTextStyle.of(
      context,
    ).style.copyWith(color: theme.onSurface, fontSize: 16);
    final rowHeight = math.max(
      44.0,
      MediaQuery.textScalerOf(context).scale(16) * 1.5 + 12,
    );
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        _buildHeader(theme, style),
        const SizedBox(height: 4),
        ExcludeSemantics(
          child: Row(
            children: [
              for (var i = 0; i < 7; i++)
                Expanded(
                  child: Center(
                    child: Text(
                      words.narrowWeekdays[(words.firstDayOfWeekIndex + i) % 7],
                      style: style.copyWith(color: theme.muted, fontSize: 13),
                    ),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 4),
        Focus(
          onKeyEvent: _onKey,
          onFocusChange: (focused) => setState(() => _focused = focused),
          child: LayoutBuilder(
            builder: (context, constraints) {
              final width = constraints.maxWidth;
              final cell = Size(width / 7, rowHeight);
              final current = _buildGrid(_month, cell, rtl, theme, style);
              final previous = switch (_previous) {
                null => null,
                final month => ExcludeSemantics(
                  child: IgnorePointer(
                    child: _buildGrid(month, cell, rtl, theme, style),
                  ),
                ),
              };
              return ClipRect(
                child: SizedBox(
                  // Always six weeks, so months don't change the height.
                  height: rowHeight * 6,
                  child: AnimatedBuilder(
                    animation: _slide,
                    builder: (context, _) {
                      final t = _slide.value;
                      final from = _slide.isAnimating ? t.sign : 0;
                      final side = rtl ? -width : width;
                      Widget at(double x, Widget child) => Transform.translate(
                        offset: Offset(x * side, 0),
                        child: Opacity(
                          opacity: (1 - x.abs()).clamp(0.0, 1.0),
                          child: child,
                        ),
                      );
                      return Stack(
                        fit: StackFit.expand,
                        children: [
                          if (previous != null && from != 0)
                            KeyedSubtree(
                              key: const ValueKey('previous'),
                              child: at(t - from, previous),
                            ),
                          KeyedSubtree(
                            key: const ValueKey('current'),
                            child: at(t, current),
                          ),
                        ],
                      );
                    },
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}

/// Draws the range as one band that wraps from week to week.
class _HighlightPainter extends CustomPainter {
  _HighlightPainter({
    required this.start,
    required this.end,
    required this.pop,
    required this.month,
    required this.cell,
    required this.rtl,
    required this.band,
    required this.ends,
  }) : super(repaint: Listenable.merge([start, end, pop]));

  final Animation<double> start;
  final Animation<double> end;
  final Animation<double> pop;
  final _Month month;
  final Size cell;
  final bool rtl;
  final Color band;
  final Color ends;

  /// Fills the days from [a] up to [b], which can lie between two days.
  void _fill(Canvas canvas, double a, double b, Color color, double size) {
    final height = math.min(cell.height - 4, cell.width) * size;
    final inset = (cell.width - math.min(cell.width, height)) / 2;
    for (var row = 0; row < 6; row++) {
      final rowStart = month.gridStart + row * 7.0;
      if (b <= rowStart || a >= rowStart + 7) continue;
      final top = row * cell.height + (cell.height - height) / 2;
      final left = (a - rowStart) * cell.width + inset;
      final right = (b - rowStart) * cell.width - inset;
      if (right <= left) continue;
      canvas
        ..save()
        ..clipRect(
          Rect.fromLTWH(0, row * cell.height, cell.width * 7, cell.height),
        )
        ..drawRRect(
          RRect.fromRectAndRadius(
            // Runs past the edge where the range goes on in another week.
            Rect.fromLTRB(
              math.max(left, -height),
              top,
              math.min(right, cell.width * 7 + height),
              top + height,
            ),
            Radius.circular(height / 2),
          ),
          Paint()..color = color,
        )
        ..restore();
    }
  }

  @override
  void paint(Canvas canvas, Size size) {
    final shown = pop.value;
    if (shown <= 0.01) return;
    final a = start.value;
    final b = end.value;
    canvas.save();
    if (rtl) {
      canvas
        ..translate(size.width, 0)
        ..scale(-1, 1);
    }
    // Days of the neighboring months are not drawn, so neither is their band.
    final first = month.start.toDouble();
    final last = month.end + 1.0;
    if (b + 1 > first && a < last) {
      final days = Path();
      for (var row = 0; row < 6; row++) {
        final rowStart = month.gridStart + row * 7;
        final from = math.max(rowStart, month.start) - rowStart;
        final to = math.min(rowStart + 7, month.end + 1) - rowStart;
        if (to <= from) continue;
        days.addRect(
          Rect.fromLTRB(
            from * cell.width,
            row * cell.height,
            to * cell.width,
            (row + 1) * cell.height,
          ),
        );
      }
      canvas.clipPath(days);
      _fill(
        canvas,
        math.min(a, b),
        math.max(a, b) + 1,
        band,
        shown.clamp(0, 1),
      );
      _fill(canvas, a, a + 1, ends, shown);
      _fill(canvas, b, b + 1, ends, shown);
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(_HighlightPainter old) =>
      old.month.start != month.start ||
      old.cell != cell ||
      old.rtl != rtl ||
      old.band != band ||
      old.ends != ends;
}
