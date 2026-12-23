// ---nihi
// title: Pull to Refresh
// description: Pulling a list stretches a drop that lets go and spins while new content loads.
// category: lists
// tags: refresh, pull, reload, feed, list, loading, indicator
// use: Feeds and inboxes that change while they are open.
// avoid: The content updates by itself, or the page doesn't scroll.
// a11y: Offer a refresh button as well, because pulling is hard with a screen reader or keyboard.
// motion: The ring follows the pull, snaps when it is far enough and springs away when loading ends.
// ---

import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// Refreshes [child], a scroll view, when it is pulled down.
///
/// ```dart
/// PullToRefresh(
///   onRefresh: () => feed.reload(),
///   child: ListView(children: posts),
/// )
/// ```
class PullToRefresh extends StatefulWidget {
  /// Creates a refresh area.
  const PullToRefresh({
    super.key,
    required this.onRefresh,
    required this.child,
    this.triggerDistance = 84,
  });

  /// Loads new content. The ring spins until it completes.
  final Future<void> Function() onRefresh;

  /// A vertical scroll view.
  final Widget child;

  /// How far to pull before letting go refreshes.
  final double triggerDistance;

  @override
  State<PullToRefresh> createState() => _PullToRefreshState();
}

class _PullToRefreshState extends State<PullToRefresh>
    with TickerProviderStateMixin {
  late final AnimationController _pull = AnimationController.unbounded(
    vsync: this,
  );
  late final AnimationController _spin = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 850),
  );
  bool _busy = false;
  bool _armed = false;

  @override
  void dispose() {
    _pull.dispose();
    _spin.dispose();
    super.dispose();
  }

  void _springTo(double target) => _pull.springTo(
    target,
    NiHiTheme.of(context).smooth,
    animate: !MediaQuery.disableAnimationsOf(context),
  );

  bool _onScroll(ScrollNotification notification) {
    if (_busy || notification.depth != 0) return false;
    if (notification is OverscrollNotification &&
        notification.dragDetails != null &&
        notification.overscroll < 0) {
      // Pulling gets harder the further it goes.
      final resistance = 0.6 / (1 + _pull.value / widget.triggerDistance);
      _pull.value -= notification.overscroll * resistance;
      final armed = _pull.value >= widget.triggerDistance * 0.8;
      if (armed && !_armed && NiHiTheme.of(context).haptics) {
        HapticFeedback.mediumImpact();
      }
      _armed = armed;
    } else if (notification is ScrollUpdateNotification && _pull.value > 0) {
      final delta = notification.scrollDelta ?? 0;
      if (delta > 0 && notification.dragDetails != null) {
        _pull.value = math.max(0, _pull.value - delta);
        _armed = _pull.value >= widget.triggerDistance * 0.8;
      }
    } else if (notification is ScrollEndNotification && _pull.value > 0) {
      _armed ? _refresh() : _springTo(0);
    }
    return false;
  }

  Future<void> _refresh() async {
    _armed = false;
    setState(() => _busy = true);
    _springTo(widget.triggerDistance * 0.75);
    if (!MediaQuery.disableAnimationsOf(context)) unawaited(_spin.repeat());
    try {
      await widget.onRefresh();
    } finally {
      if (mounted) {
        _spin.stop();
        setState(() => _busy = false);
        _springTo(0);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return NotificationListener<ScrollNotification>(
      onNotification: _onScroll,
      child: ScrollConfiguration(
        // The pull is drawn here, so the platform's own effects stay out.
        behavior: ScrollConfiguration.of(context).copyWith(
          overscroll: false,
          physics: const AlwaysScrollableScrollPhysics(
            parent: ClampingScrollPhysics(),
          ),
        ),
        child: Stack(
          children: [
            AnimatedBuilder(
              animation: _pull,
              builder: (context, child) => Transform.translate(
                offset: Offset(0, math.max(0, _pull.value)),
                child: child,
              ),
              child: widget.child,
            ),
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              child: Semantics(
                liveRegion: _busy,
                label: _busy ? 'Refreshing' : null,
                child: IgnorePointer(
                  child: AnimatedBuilder(
                    animation: Listenable.merge([_pull, _spin]),
                    builder: (context, _) => CustomPaint(
                      size: Size(double.infinity, math.max(0, _pull.value)),
                      painter: _RingPainter(
                        progress: (_pull.value / widget.triggerDistance / 0.8)
                            .clamp(0.0, 1.0),
                        turn: _spin.value,
                        busy: _busy,
                        color: theme.accent,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  const _RingPainter({
    required this.progress,
    required this.turn,
    required this.busy,
    required this.color,
  });

  final double progress;
  final double turn;
  final bool busy;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.height < 10) return;
    final radius = math.min(13.0, size.height / 3);
    canvas.drawArc(
      Rect.fromCircle(center: size.center(Offset.zero), radius: radius),
      -math.pi / 2 + turn * math.pi * 2,
      math.pi * 2 * (busy ? 0.7 : progress * 0.92),
      false,
      Paint()
        ..color = color.withValues(alpha: 0.3 + 0.7 * progress)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(_RingPainter old) => true;
}
