// ---nihi
// title: Week Strip
// description: A swipeable row of days, a week at a time, with a pill that springs to the picked day and dots on busy days.
// category: selection
// tags: date, day, week, calendar, picker, schedule, strip, booking
// use: Picking a day close to today, such as a booking, a workout or a departure.
// avoid: The date can be months away. A full calendar gets there faster.
// keys: Arrow Left or Right = Picks the next or previous day | Tab = Moves into and out of the week
// a11y: Every day reads its full weekday and date, and whether it is selected or has events.
// motion: The pill slides between days with a bouncy spring, and the strip pages by week. Reduced motion moves both at once.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// A strip of seven days that swipes a week at a time.
///
/// ```dart
/// WeekStrip(
///   selected: departure,
///   onChanged: (day) => setState(() => departure = day),
///   hasEvents: (day) => openSpots.contains(day),
/// )
/// ```
class WeekStrip extends StatefulWidget {
  /// Creates a week strip. Pass a null [onChanged] to make it read-only.
  const WeekStrip({
    super.key,
    required this.selected,
    required this.onChanged,
    this.firstDayOfWeek = DateTime.monday,
    this.today,
    this.hasEvents,
    this.weekdayLabels,
    this.weekdayNames,
    this.height = 76,
  });

  /// The picked day. Only its date counts.
  final DateTime selected;

  /// Called with the day the user taps.
  final ValueChanged<DateTime>? onChanged;

  /// The weekday each row starts on, from [DateTime.monday] to
  /// [DateTime.sunday].
  final int firstDayOfWeek;

  /// The day marked as today. Defaults to [DateTime.now].
  final DateTime? today;

  /// Whether a day gets a dot under its number.
  final bool Function(DateTime day)? hasEvents;

  /// Short labels shown above the numbers, Monday first. Defaults to
  /// English: Mon, Tue and so on.
  final List<String>? weekdayLabels;

  /// Full names read by screen readers, Monday first. Defaults to English.
  final List<String>? weekdayNames;

  /// Height of the strip.
  final double height;

  /// Mon to Sun.
  static const shortNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  /// Monday to Sunday.
  static const longNames = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];

  @override
  State<WeekStrip> createState() => _WeekStripState();
}

/// Pages are counted from this one, the week of the first selected day.
const _origin = 10000;

DateTime _date(DateTime d) => DateTime(d.year, d.month, d.day);

bool _same(DateTime a, DateTime b) =>
    a.year == b.year && a.month == b.month && a.day == b.day;

class _WeekStripState extends State<WeekStrip> {
  late final DateTime _anchor = _weekStart(widget.selected);
  late final PageController _pages = PageController(initialPage: _origin);

  DateTime _weekStart(DateTime day) {
    final d = _date(day);
    final back = (d.weekday - widget.firstDayOfWeek + 7) % 7;
    return DateTime(d.year, d.month, d.day - back);
  }

  int _pageOf(DateTime day) =>
      _origin + (_weekStart(day).difference(_anchor).inHours / 24 / 7).round();

  DateTime _startOf(int page) =>
      DateTime(_anchor.year, _anchor.month, _anchor.day + (page - _origin) * 7);

  @override
  void didUpdateWidget(WeekStrip oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (_same(oldWidget.selected, widget.selected) || !_pages.hasClients) {
      return;
    }
    final page = _pageOf(widget.selected);
    if (page == _pages.page?.round()) return;
    if (MediaQuery.disableAnimationsOf(context)) {
      _pages.jumpToPage(page);
    } else {
      _pages.animateToPage(
        page,
        duration: const Duration(milliseconds: 380),
        curve: Curves.easeOutCubic,
      );
    }
  }

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // Grows with large text, so the labels never get cut off.
    final scaler = MediaQuery.textScalerOf(context);
    final content = scaler.scale(12) * 1.3 + scaler.scale(18) * 1.2 + 25;
    return SizedBox(
      height: content > widget.height ? content : widget.height,
      child: PageView.builder(
        controller: _pages,
        physics: MediaQuery.disableAnimationsOf(context)
            ? const PageScrollPhysics(parent: ClampingScrollPhysics())
            : null,
        itemBuilder: (context, page) => _Week(
          start: _startOf(page),
          strip: widget,
          today: _date(widget.today ?? DateTime.now()),
        ),
      ),
    );
  }
}

class _Week extends StatelessWidget {
  const _Week({required this.start, required this.strip, required this.today});

  final DateTime start;
  final WeekStrip strip;
  final DateTime today;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final days = [
      for (var i = 0; i < 7; i++)
        DateTime(start.year, start.month, start.day + i),
    ];
    final index = days.indexWhere((d) => _same(d, strip.selected));
    final labels = strip.weekdayLabels ?? WeekStrip.shortNames;
    final names = strip.weekdayNames ?? WeekStrip.longNames;
    return LayoutBuilder(
      builder: (context, constraints) {
        final cell = constraints.maxWidth / 7;
        return Stack(
          children: [
            if (index >= 0)
              Positioned.fill(
                child: SpringBuilder(
                  value: index.toDouble(),
                  spring: theme.bouncy,
                  builder: (context, t, child) => Transform.translate(
                    offset: Offset(t * cell, 0),
                    child: child,
                  ),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 3),
                      child: SizedBox(
                        width: cell - 6,
                        height: double.infinity,
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            color: theme.accent,
                            borderRadius: BorderRadius.circular(
                              theme.radiusMedium,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ArrowKeyGroup(
              axis: Axis.horizontal,
              selectOnMove: true,
              child: Row(
                children: [
                  for (final (i, day) in days.indexed)
                    Expanded(
                      child: _Day(
                        day: day,
                        label: labels[day.weekday - 1],
                        name: names[day.weekday - 1],
                        selected: i == index,
                        today: _same(day, today),
                        dot: strip.hasEvents?.call(day) ?? false,
                        onTap: strip.onChanged == null
                            ? null
                            : () => strip.onChanged!(day),
                      ),
                    ),
                ],
              ),
            ),
          ],
        );
      },
    );
  }
}

class _Day extends StatelessWidget {
  const _Day({
    required this.day,
    required this.label,
    required this.name,
    required this.selected,
    required this.today,
    required this.dot,
    required this.onTap,
  });

  final DateTime day;
  final String label;
  final String name;
  final bool selected;
  final bool today;
  final bool dot;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final duration = MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 180);
    final ink = selected ? theme.onAccent : theme.onSurface;
    final soft = selected ? theme.onAccent : theme.muted;
    return Pressable(
      onTap: onTap,
      selected: selected,
      inGroup: true,
      haptics: true,
      scale: 0.92,
      semanticLabel: [
        '$name ${day.day}',
        if (today) 'today',
        if (dot) 'has events',
      ].join(', '),
      child: SizedBox.expand(
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            spacing: 4,
            children: [
              AnimatedDefaultTextStyle(
                duration: duration,
                style: TextStyle(
                  color: soft,
                  fontSize: 12,
                  fontWeight: FontWeight.w500,
                ),
                child: Text(label),
              ),
              AnimatedDefaultTextStyle(
                duration: duration,
                style: TextStyle(
                  color: ink,
                  fontSize: 18,
                  height: 1.2,
                  fontWeight: today || selected
                      ? FontWeight.w700
                      : FontWeight.w500,
                  fontFeatures: const [FontFeature.tabularFigures()],
                  decoration: today && !selected
                      ? TextDecoration.underline
                      : TextDecoration.none,
                  decorationColor: theme.onSurface,
                  decorationThickness: 2,
                ),
                child: Text('${day.day}'),
              ),
              AnimatedContainer(
                duration: duration,
                width: 5,
                height: 5,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: dot ? soft : soft.withValues(alpha: 0),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
