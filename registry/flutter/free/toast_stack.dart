// ---nihi
// title: Toast Stack
// description: Short messages that pile up at the bottom edge, fan out on hover or tap, and can be flung away.
// category: feedback
// tags: toast, snackbar, notification, message, undo, stack, spring
// use: Short feedback that needs no answer, optionally with an undo action.
// avoid: People must read or decide something. Use Spring Alert.
// keys: Tab = Reaches the action of a message
// a11y: Messages are announced, and they stay until dismissed while a screen reader is on.
// motion: Messages pile up, fan out on touch and can be thrown away.
// ---

import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// A message shown by [ToastStackState.show].
@immutable
class Toast {
  /// Creates a message.
  const Toast(
    this.title, {
    this.message,
    this.actionLabel,
    this.onAction,
    this.duration = const Duration(seconds: 5),
  });

  /// The main line. Say what happened.
  final String title;

  /// Optional detail below the title.
  final String? message;

  /// Label of an optional button, such as "Undo".
  final String? actionLabel;

  /// Called when the button is pressed. The toast then leaves.
  final VoidCallback? onAction;

  /// How long it stays. Null keeps it until it is dismissed.
  final Duration? duration;
}

/// Hosts toasts above [child].
///
/// Put one around the whole app, then show messages from anywhere below it:
///
/// ```dart
/// MaterialApp(
///   builder: (context, child) => ToastStack(child: child!),
///   home: const HomePage(),
/// );
///
/// ToastStack.of(context).show(const Toast('Link copied'));
/// ```
///
/// Hovering or tapping the pile fans it out and pauses the timers. Toasts
/// leave with a sideways swipe or their close button, and never leave by
/// themselves while assistive navigation is on.
class ToastStack extends StatefulWidget {
  /// Creates a host for toasts.
  const ToastStack({super.key, required this.child, this.maxWidth = 380});

  /// The content under the toasts.
  final Widget child;

  /// The widest a toast can be.
  final double maxWidth;

  /// The nearest host above [context].
  static ToastStackState of(BuildContext context) {
    final state = context.findAncestorStateOfType<ToastStackState>();
    assert(state != null, 'No ToastStack found above this context.');
    return state!;
  }

  @override
  State<ToastStack> createState() => ToastStackState();
}

class _Entry {
  _Entry(this.toast, TickerProvider vsync)
    : presence = AnimationController.unbounded(vsync: vsync),
      drag = AnimationController.unbounded(vsync: vsync);

  final Toast toast;

  /// 0 when absent, 1 when settled. Every position in the pile derives from
  /// this, so toasts arriving and leaving at once always stay consistent.
  final AnimationController presence;

  /// Sideways offset in pixels.
  final AnimationController drag;
  Timer? timer;
  bool leaving = false;

  void dispose() {
    timer?.cancel();
    presence.dispose();
    drag.dispose();
  }
}

/// Shows and dismisses toasts. Get it with [ToastStack.of].
class ToastStackState extends State<ToastStack> with TickerProviderStateMixin {
  static const int _limit = 4;

  /// Newest first.
  final List<_Entry> _entries = [];

  /// 0 when piled up, 1 when fanned out. Made up front, because dispose
  /// can't make it once the widget has left the tree.
  late final AnimationController _fan;
  bool _fanned = false;
  Timer? _hoverExit;

  bool get _animate => !MediaQuery.disableAnimationsOf(context);

  @override
  void initState() {
    super.initState();
    _fan = AnimationController.unbounded(vsync: this);
  }

  /// Adds [toast] to the front of the pile.
  void show(Toast toast) {
    final theme = NiHiTheme.of(context);
    final entry = _Entry(toast, this);
    entry.presence.addStatusListener((status) {
      if (status.isCompleted && entry.leaving) _remove(entry);
    });
    setState(() => _entries.insert(0, entry));
    entry.presence.springTo(1, theme.smooth, animate: _animate);
    _startTimer(entry);
    final staying = _entries.where((e) => !e.leaving).toList();
    if (staying.length > _limit) _dismiss(staying.last);
  }

  /// Dismisses every toast.
  void clear() {
    for (final entry in [..._entries]) {
      _dismiss(entry);
    }
  }

  @override
  void dispose() {
    _hoverExit?.cancel();
    for (final entry in _entries) {
      entry.dispose();
    }
    _fan.dispose();
    super.dispose();
  }

  void _startTimer(_Entry entry) {
    entry.timer?.cancel();
    final duration = entry.toast.duration;
    if (duration == null ||
        _fanned ||
        MediaQuery.accessibleNavigationOf(context)) {
      return;
    }
    entry.timer = Timer(duration, () => _dismiss(entry));
  }

  void _dismiss(_Entry entry, {double velocity = 0}) {
    if (entry.leaving) return;
    entry.timer?.cancel();
    if (!_animate) return _remove(entry);
    setState(() => entry.leaving = true);
    final theme = NiHiTheme.of(context);
    if (entry.drag.value != 0) {
      entry.drag.springTo(
        entry.drag.value.sign * MediaQuery.sizeOf(context).width,
        theme.smooth,
        velocity: velocity,
      );
    }
    entry.presence.springTo(0, theme.snappy);
  }

  void _remove(_Entry entry) {
    if (!mounted || !_entries.contains(entry)) return;
    setState(() => _entries.remove(entry));
    // Its widgets still listen to the controllers until the next build.
    WidgetsBinding.instance.addPostFrameCallback((_) => entry.dispose());
    if (_entries.isEmpty) _setFanned(false);
  }

  void _setFanned(bool fanned) {
    _hoverExit?.cancel();
    if (_fanned == fanned) return;
    setState(() => _fanned = fanned);
    _fan.springTo(
      fanned ? 1 : 0,
      NiHiTheme.of(context).smooth,
      animate: _animate,
    );
    for (final entry in _entries) {
      if (fanned) {
        entry.timer?.cancel();
      } else if (!entry.leaving) {
        _startTimer(entry);
      }
    }
  }

  void _endDrag(_Entry entry, double velocity) {
    final offset = entry.drag.value;
    final flicked = velocity.abs() > 600 && velocity.sign == offset.sign;
    if (offset.abs() > 110 || flicked) {
      _dismiss(entry, velocity: velocity);
    } else {
      entry.drag.springTo(
        0,
        NiHiTheme.of(context).bouncy,
        velocity: velocity,
        animate: _animate,
      );
    }
  }

  /// How many toasts are in front of [entry], counting arriving and leaving
  /// ones as fractions.
  double _depth(_Entry entry) {
    var depth = 0.0;
    for (final other in _entries) {
      if (other == entry) break;
      depth += other.presence.value;
    }
    return depth;
  }

  Widget _buildToast(_Entry entry) {
    return AnimatedBuilder(
      animation: Listenable.merge([
        _fan,
        entry.drag,
        for (final other in _entries) other.presence,
      ]),
      child: _ToastCard(
        toast: entry.toast,
        onClose: () => _dismiss(entry),
        onAction: () {
          entry.toast.onAction?.call();
          _dismiss(entry);
        },
      ),
      builder: (context, child) {
        final theme = NiHiTheme.of(context);
        final fan = _fan.value.clamp(0.0, 1.0);
        final depth = math.max(0.0, _depth(entry));
        final buried = depth * (1 - fan);
        final opacity =
            entry.presence.value.clamp(0.0, 1.0) * (3 - buried).clamp(0.0, 1.0);
        return Transform.translate(
          offset: Offset(entry.drag.value, 0),
          child: Transform.scale(
            scale: math.max(0.6, 1 - 0.05 * buried),
            alignment: Alignment.topCenter,
            child: Opacity(
              opacity: opacity,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: theme.surface,
                  borderRadius: BorderRadius.circular(theme.radiusMedium),
                  border: Border.all(color: theme.track.withValues(alpha: 0.3)),
                  boxShadow: [
                    BoxShadow(
                      color: theme.shadow,
                      blurRadius: 24,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                // Only the front toast is readable while they are piled up.
                child: Opacity(
                  opacity: (1 - buried).clamp(0.0, 1.0),
                  child: child,
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.passthrough,
    children: [
      widget.child,
      if (_entries.isNotEmpty)
        Positioned.fill(
          child: CustomMultiChildLayout(
            delegate: _PileLayout(
              entries: [..._entries],
              fan: _fan,
              maxWidth: widget.maxWidth,
              bottom:
                  16 +
                  math.max(
                    MediaQuery.viewPaddingOf(context).bottom,
                    MediaQuery.viewInsetsOf(context).bottom,
                  ),
            ),
            children: [
              // Painted back to front.
              for (final entry in _entries.reversed)
                LayoutId(
                  key: ObjectKey(entry),
                  id: entry,
                  child: IgnorePointer(
                    ignoring: entry.leaving,
                    child: TapRegion(
                      groupId: this,
                      onTapOutside: (_) => _setFanned(false),
                      child: MouseRegion(
                        onEnter: (_) => _setFanned(true),
                        // Waits, so crossing a gap doesn't close the fan.
                        onExit: (_) => _hoverExit = Timer(
                          const Duration(milliseconds: 200),
                          () => _setFanned(false),
                        ),
                        child: GestureDetector(
                          onTap: () => _setFanned(true),
                          onHorizontalDragStart: (_) {
                            entry.timer?.cancel();
                            entry.drag.stop();
                          },
                          onHorizontalDragUpdate: (details) =>
                              entry.drag.value += details.delta.dx,
                          onHorizontalDragEnd: (details) {
                            _endDrag(
                              entry,
                              details.velocity.pixelsPerSecond.dx,
                            );
                            if (!entry.leaving) _startTimer(entry);
                          },
                          excludeFromSemantics: true,
                          child: _buildToast(entry),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
    ],
  );
}

/// Places toasts along the bottom, blending between the pile and the fan.
class _PileLayout extends MultiChildLayoutDelegate {
  _PileLayout({
    required this.entries,
    required this.fan,
    required this.maxWidth,
    required this.bottom,
  }) : super(
         relayout: Listenable.merge([
           fan,
           for (final entry in entries) entry.presence,
         ]),
       );

  final List<_Entry> entries;
  final Animation<double> fan;
  final double maxWidth;
  final double bottom;

  @override
  void performLayout(Size size) {
    final width = math.max(0.0, math.min(maxWidth, size.width - 32));
    var piled = 0.0;
    var fanned = 0.0;
    for (final entry in entries) {
      final child = layoutChild(
        entry,
        BoxConstraints(
          minWidth: width,
          maxWidth: width,
          maxHeight: size.height,
        ),
      );
      final presence = entry.presence.value;
      final lift = piled + (fanned - piled) * fan.value;
      // Toasts rise in from below the edge, but fade out where they are.
      final hidden = entry.leaving
          ? 0.0
          : (1 - presence) * (child.height + bottom);
      positionChild(
        entry,
        Offset(
          (size.width - width) / 2,
          size.height - bottom - child.height - lift + hidden,
        ),
      );
      piled += presence * 12;
      fanned += presence * (child.height + 8);
    }
  }

  @override
  bool shouldRelayout(_PileLayout old) => true;
}

class _ToastCard extends StatelessWidget {
  const _ToastCard({
    required this.toast,
    required this.onClose,
    required this.onAction,
  });

  final Toast toast;
  final VoidCallback onClose;
  final VoidCallback onAction;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final message = toast.message;
    final action = toast.actionLabel;
    return Semantics(
      container: true,
      liveRegion: true,
      child: Material(
        type: MaterialType.transparency,
        child: Padding(
          padding: const EdgeInsetsDirectional.fromSTEB(18, 6, 6, 6),
          child: Row(
            children: [
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        toast.title,
                        style: TextStyle(
                          color: theme.onSurface,
                          fontSize: 15,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      if (message != null)
                        Text(
                          message,
                          style: TextStyle(color: theme.muted, fontSize: 14),
                        ),
                    ],
                  ),
                ),
              ),
              if (action != null)
                TextButton(
                  style: TextButton.styleFrom(
                    foregroundColor: theme.accent,
                    minimumSize: const Size(48, 48),
                  ),
                  onPressed: onAction,
                  child: Text(action),
                ),
              // Not an IconButton: its tooltip needs an Overlay, which does
              // not exist above the app's Navigator.
              Semantics(
                button: true,
                label: MaterialLocalizations.of(context).closeButtonTooltip,
                child: InkResponse(
                  onTap: onClose,
                  radius: 22,
                  child: SizedBox.square(
                    dimension: 48,
                    child: Icon(Icons.close, size: 18, color: theme.muted),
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
