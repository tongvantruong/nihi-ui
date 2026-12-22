// ---nihi
// title: Hold Button
// description: A button for risky actions that fills while you hold it and springs back if you let go early.
// category: buttons
// tags: button, hold, long press, confirm, delete, destructive, haptics
// use: Actions that can't be undone, such as deleting an account.
// avoid: The action is harmless or can be undone. Use Spring Button with an undo message.
// keys: Hold Enter or Space = Fills the button
// a11y: Screen readers get a normal button, because holding is hard with them.
// motion: Fills at a steady speed and springs back when released early.
// ---

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// A button that must be held before it acts.
///
/// Holding Space or Enter works too. Screen readers can't hold, so for them
/// it is a normal button: offer an undo if the action can't be reversed.
///
/// ```dart
/// HoldButton(
///   label: 'Hold to delete',
///   doneLabel: 'Deleted',
///   onConfirmed: deleteProject,
/// )
/// ```
class HoldButton extends StatefulWidget {
  /// Creates a button. Pass a null [onConfirmed] to disable it.
  const HoldButton({
    super.key,
    required this.label,
    required this.onConfirmed,
    this.doneLabel,
    this.duration = const Duration(milliseconds: 1100),
    this.color,
    this.onColor,
  });

  /// The text. Say that it needs holding.
  final String label;

  /// Shown for a moment after confirming. Defaults to [label].
  final String? doneLabel;

  /// Called once the button has been held for [duration].
  final VoidCallback? onConfirmed;

  /// How long it has to be held.
  final Duration duration;

  /// Fill color. Defaults to [NiHiTheme.accent].
  final Color? color;

  /// Text color on the fill. Defaults to [NiHiTheme.onAccent].
  final Color? onColor;

  @override
  State<HoldButton> createState() => _HoldButtonState();
}

class _HoldButtonState extends State<HoldButton> with TickerProviderStateMixin {
  /// Fill amount from 0 to 1.
  late final AnimationController _fill = AnimationController.unbounded(
    vsync: this,
  )..addStatusListener(_onFillStatus);
  late final AnimationController _press = AnimationController.unbounded(
    vsync: this,
  );
  bool _holding = false;
  bool _done = false;
  bool _focused = false;
  Timer? _reset;

  bool get _enabled => widget.onConfirmed != null;
  bool get _animate => !MediaQuery.disableAnimationsOf(context);

  @override
  void dispose() {
    _reset?.cancel();
    _fill.dispose();
    _press.dispose();
    super.dispose();
  }

  void _start() {
    if (!_enabled || _done || _holding) return;
    _holding = true;
    _press.springTo(1, NiHiTheme.of(context).snappy, animate: _animate);
    // Constant speed. It runs under reduced motion too, because the fill
    // shows how much longer to hold.
    final seconds = widget.duration.inMicroseconds / 1e6;
    _fill.animateWith(
      GravitySimulation(0, _fill.value.clamp(0.0, 1.0), 1, 1 / seconds),
    );
  }

  void _stop() {
    if (!_holding) return;
    _holding = false;
    final theme = NiHiTheme.of(context);
    _press.springTo(0, theme.bouncy, animate: _animate);
    if (!_done) {
      _fill.springTo(0, theme.smooth, velocity: 0, animate: _animate);
    }
  }

  void _onFillStatus(AnimationStatus status) {
    if (status.isCompleted && _holding && !_done) _confirm();
  }

  void _confirm() {
    if (!_enabled || _done) return;
    if (NiHiTheme.of(context).haptics) HapticFeedback.heavyImpact();
    setState(() => _done = true);
    _fill.value = 1;
    _stop();
    widget.onConfirmed!();
    _reset = Timer(const Duration(milliseconds: 1400), () {
      setState(() => _done = false);
      _fill.springTo(
        0,
        NiHiTheme.of(context).smooth,
        velocity: 0,
        animate: _animate,
      );
    });
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event.logicalKey != LogicalKeyboardKey.space &&
        event.logicalKey != LogicalKeyboardKey.enter) {
      return KeyEventResult.ignored;
    }
    if (event is KeyDownEvent) _start();
    if (event is KeyUpEvent) _stop();
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final label = _done ? widget.doneLabel ?? widget.label : widget.label;
    Widget face(Color background, Color foreground) => Container(
      constraints: const BoxConstraints(minHeight: 52, minWidth: 64),
      color: background,
      padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 12),
      child: Center(
        widthFactor: 1,
        heightFactor: 1,
        child: Text(
          label,
          textAlign: TextAlign.center,
          style: TextStyle(
            color: foreground,
            fontSize: 16,
            fontWeight: FontWeight.w500,
          ),
        ),
      ),
    );
    final ring =
        _focused &&
        FocusManager.instance.highlightMode == FocusHighlightMode.traditional;

    return Semantics(
      container: true,
      button: true,
      enabled: _enabled,
      liveRegion: _done,
      label: label,
      onTap: _enabled ? _confirm : null,
      excludeSemantics: true,
      child: Focus(
        canRequestFocus: _enabled,
        onKeyEvent: _onKey,
        onFocusChange: (focused) {
          if (!focused) _stop();
          setState(() => _focused = focused);
        },
        child: MouseRegion(
          cursor: _enabled
              ? SystemMouseCursors.click
              : SystemMouseCursors.basic,
          child: GestureDetector(
            // A tap recognizer would give up when the finger moves a little.
            onLongPressDown: (_) => _start(),
            onLongPressCancel: _stop,
            onLongPressEnd: (_) => _stop(),
            child: AnimatedBuilder(
              animation: _press,
              builder: (context, child) =>
                  Transform.scale(scale: 1 - 0.04 * _press.value, child: child),
              child: Opacity(
                opacity: _enabled ? 1 : 0.4,
                child: DecoratedBox(
                  position: DecorationPosition.foreground,
                  decoration: ShapeDecoration(
                    shape: StadiumBorder(
                      side: BorderSide(
                        color: theme.onSurface.withValues(alpha: ring ? 1 : 0),
                        width: 2,
                        strokeAlign: 3,
                      ),
                    ),
                  ),
                  child: ClipPath(
                    clipper: const ShapeBorderClipper(shape: StadiumBorder()),
                    child: Stack(
                      fit: StackFit.passthrough,
                      children: [
                        face(
                          Color.lerp(theme.surface, theme.track, 0.22)!,
                          theme.onSurface,
                        ),
                        Positioned.fill(
                          child: ClipRect(
                            clipper: _FillClipper(
                              _fill,
                              Directionality.of(context) == TextDirection.rtl,
                            ),
                            child: face(
                              widget.color ?? theme.accent,
                              widget.onColor ?? theme.onAccent,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _FillClipper extends CustomClipper<Rect> {
  _FillClipper(this.fill, this.rtl) : super(reclip: fill);

  final Animation<double> fill;
  final bool rtl;

  @override
  Rect getClip(Size size) {
    final width = size.width * fill.value.clamp(0.0, 1.0);
    return Rect.fromLTWH(rtl ? size.width - width : 0, 0, width, size.height);
  }

  @override
  bool shouldReclip(_FillClipper old) => old.fill != fill || old.rtl != rtl;
}
