// ---nihi
// title: Timeline
// description: Events along a line that draws itself down to the current one, which gives off a soft pulse.
// category: lists
// tags: timeline, tracking, order status, history, activity, delivery, steps
// use: Delivery tracking, order history and activity logs.
// avoid: People move through the steps themselves. Use Step Indicator.
// a11y: Every event is read with its time and whether it has happened yet.
// motion: Finished events appear one after another as the line reaches them.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// One event of a [Timeline].
@immutable
class TimelineEvent {
  /// Creates an event.
  const TimelineEvent({required this.title, this.time, this.text});

  /// What happened.
  final String title;

  /// When it happened or is expected.
  final String? time;

  /// More about it.
  final String? text;
}

/// Events from first to last.
///
/// ```dart
/// Timeline(
///   current: 1,
///   events: const [
///     TimelineEvent(title: 'Packed', time: '09:12'),
///     TimelineEvent(title: 'On its way', time: '11:40'),
///     TimelineEvent(title: 'Delivered'),
///   ],
/// )
/// ```
class Timeline extends StatelessWidget {
  /// Creates a timeline.
  const Timeline({super.key, required this.events, required this.current});

  /// The events, oldest first.
  final List<TimelineEvent> events;

  /// The latest event that has happened. Use -1 when none has.
  final int current;

  @override
  Widget build(BuildContext context) => SpringBuilder(
    from: -1,
    value: current.toDouble(),
    spring: const SpringDescription(mass: 1, stiffness: 60, damping: 16),
    builder: (context, at, _) => Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (final (i, event) in events.indexed)
          _event(context, i, event, (at - i + 1).clamp(0.0, 1.0), at - i),
      ],
    ),
  );

  Widget _event(
    BuildContext context,
    int i,
    TimelineEvent event,
    double reached,
    double past,
  ) {
    final theme = NiHiTheme.of(context);
    final state = i < current
        ? 'done'
        : i == current
        ? 'latest'
        : 'not yet';
    return Semantics(
      label: [event.title, ?event.time, state, ?event.text].join(', '),
      excludeSemantics: true,
      child: CustomPaint(
        painter: _RailPainter(
          reached: reached,
          below: past.clamp(0.0, 1.0),
          first: i == 0,
          last: i == events.length - 1,
          current: i == current,
          theme: theme,
          rtl: Directionality.of(context) == TextDirection.rtl,
        ),
        child: Padding(
          padding: EdgeInsetsDirectional.only(
            start: 42,
            bottom: i == events.length - 1 ? 0 : 24,
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 12,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      event.title,
                      style: TextStyle(
                        color: Color.lerp(
                          theme.muted,
                          theme.onSurface,
                          reached,
                        ),
                        fontSize: 16,
                        height: 1.5,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    if (event.text != null)
                      Text(
                        event.text!,
                        style: TextStyle(
                          color: theme.muted,
                          fontSize: 15,
                          height: 1.4,
                        ),
                      ),
                  ],
                ),
              ),
              if (event.time != null)
                Text(
                  event.time!,
                  style: TextStyle(
                    color: theme.muted,
                    fontSize: 15,
                    height: 1.6,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _RailPainter extends CustomPainter {
  const _RailPainter({
    required this.reached,
    required this.below,
    required this.first,
    required this.last,
    required this.current,
    required this.theme,
    required this.rtl,
  });

  final double reached;
  final double below;
  final bool first;
  final bool last;
  final bool current;
  final NiHiTheme theme;
  final bool rtl;

  @override
  void paint(Canvas canvas, Size size) {
    if (rtl) {
      canvas.translate(size.width, 0);
      canvas.scale(-1, 1);
    }
    const center = Offset(13, 12);
    final rail = Paint()
      ..color = theme.line
      ..strokeWidth = 3
      ..strokeCap = StrokeCap.round;
    if (!last) {
      final start = center + const Offset(0, 14);
      final end = Offset(13, size.height - 3);
      canvas.drawLine(start, end, rail);
      if (below > 0) {
        canvas.drawLine(
          start,
          Offset.lerp(start, end, below)!,
          rail..color = theme.accent,
        );
      }
    }
    if (current) {
      canvas.drawCircle(
        center,
        12 * reached,
        Paint()..color = theme.accent.withValues(alpha: 0.2),
      );
    }
    canvas.drawCircle(
      center,
      6,
      Paint()
        ..color = theme.line
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3,
    );
    canvas.drawCircle(center, 7.5 * reached, Paint()..color = theme.accent);
  }

  @override
  bool shouldRepaint(_RailPainter old) => true;
}
