// ---nihi
// title: Tactile Switch
// description: An on/off switch whose thumb stretches under the finger, carries fling velocity and squashes against the end of its track.
// category: selection
// tags: switch, toggle, spring, haptics, form, settings
// use: A setting that takes effect at once.
// avoid: The change needs a Save button. Use Spring Checkbox.
// keys: Enter or Space = Switches
// a11y: Announced as a switch that is on or off.
// motion: The thumb stretches under the finger and keeps the speed of a flick.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// A spring-driven on/off switch.
///
/// Like Flutter's own `Switch`, it is controlled: update [value] when
/// [onChanged] is called. If you don't, the thumb springs back.
///
/// It can be tapped, dragged, or toggled with Space and Enter. Motion is
/// skipped when the platform asks for reduced motion.
///
/// ```dart
/// TactileSwitch(
///   value: notificationsOn,
///   semanticLabel: 'Notifications',
///   onChanged: (value) => setState(() => notificationsOn = value),
/// )
/// ```
class TactileSwitch extends StatefulWidget {
  /// Creates a switch. Pass a null [onChanged] to disable it.
  const TactileSwitch({
    super.key,
    required this.value,
    required this.onChanged,
    this.semanticLabel,
    this.activeColor,
    this.inactiveColor,
    this.focusNode,
    this.autofocus = false,
  });

  /// Whether the switch is on.
  final bool value;

  /// Called with the requested value. Null disables the switch.
  final ValueChanged<bool>? onChanged;

  /// What the switch controls, read by screen readers.
  final String? semanticLabel;

  /// Track color when on. Defaults to [NiHiTheme.accent].
  final Color? activeColor;

  /// Track color when off. Defaults to [NiHiTheme.track].
  final Color? inactiveColor;

  /// Optional focus node for keyboard control.
  final FocusNode? focusNode;

  /// Whether to request focus when first built.
  final bool autofocus;

  @override
  State<TactileSwitch> createState() => _TactileSwitchState();
}

class _TactileSwitchState extends State<TactileSwitch>
    with TickerProviderStateMixin {
  static const Size _trackSize = Size(56, 34);
  static const double _padding = 3;
  static const double _travel = 56 - 34;

  /// Thumb position: 0 is off, 1 is on. Springs may briefly pass either end.
  late final AnimationController _position = AnimationController.unbounded(
    vsync: this,
    value: widget.value ? 1 : 0,
  );

  /// How far the thumb is pressed, from 0 to 1.
  late final AnimationController _press = AnimationController.unbounded(
    vsync: this,
  );

  bool _dragging = false;
  bool _focused = false;
  double _releaseVelocity = 0;

  bool get _enabled => widget.onChanged != null;
  bool get _animate => !MediaQuery.disableAnimationsOf(context);

  @override
  void didUpdateWidget(TactileSwitch oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.value != widget.value && !_dragging) _settle();
    if (!_enabled) {
      _dragging = false;
      _setPressed(false);
      if (oldWidget.onChanged != null) _settle();
    }
  }

  @override
  void dispose() {
    _position.dispose();
    _press.dispose();
    super.dispose();
  }

  void _settle() {
    _position.springTo(
      widget.value ? 1 : 0,
      NiHiTheme.of(context).bouncy,
      velocity: _releaseVelocity == 0 ? null : _releaseVelocity,
      animate: _animate,
    );
    _releaseVelocity = 0;
  }

  void _setPressed(bool pressed) => _press.springTo(
    pressed ? 1 : 0,
    NiHiTheme.of(context).snappy,
    animate: _animate,
  );

  void _request(bool value) {
    if (!_enabled || value == widget.value) return;
    if (NiHiTheme.of(context).haptics) HapticFeedback.lightImpact();
    widget.onChanged!(value);
  }

  void _toggle() => _request(!widget.value);

  /// Converts horizontal pixels to track units, flipped for right-to-left.
  double _toUnits(double dx) =>
      (Directionality.of(context) == TextDirection.rtl ? -dx : dx) / _travel;

  void _onDragStart(DragStartDetails details) {
    _dragging = true;
    _position.stop();
    _setPressed(true);
  }

  void _onDragUpdate(DragUpdateDetails details) {
    final before = _position.value;
    final after = (before + _toUnits(details.delta.dx)).clamp(0.0, 1.0);
    _position.value = after;
    if ((before < 0.5) != (after < 0.5) && NiHiTheme.of(context).haptics) {
      HapticFeedback.selectionClick();
    }
  }

  void _endDrag(double velocity) {
    if (!_dragging) return;
    _dragging = false;
    _setPressed(false);
    // A flick decides by direction, a slow release by the nearest end.
    final target = velocity.abs() > 4 ? velocity > 0 : _position.value >= 0.5;
    _releaseVelocity = velocity.clamp(-20.0, 20.0);
    _request(target);
    // Runs after the parent has had a frame to accept the new value, so a
    // rejected change springs back to where it started.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && !_dragging && !_position.isAnimating) _settle();
    });
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Semantics(
      container: true,
      toggled: widget.value,
      enabled: _enabled,
      label: widget.semanticLabel,
      onTap: _enabled ? _toggle : null,
      child: FocusableActionDetector(
        enabled: _enabled,
        focusNode: widget.focusNode,
        autofocus: widget.autofocus,
        mouseCursor: _enabled
            ? SystemMouseCursors.click
            : SystemMouseCursors.basic,
        onShowFocusHighlight: (focused) => setState(() => _focused = focused),
        actions: {
          ActivateIntent: CallbackAction<ActivateIntent>(
            onInvoke: (_) => _toggle(),
          ),
        },
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: true,
          onTapDown: _enabled ? (_) => _setPressed(true) : null,
          onTapCancel: _enabled ? () => _setPressed(false) : null,
          onTapUp: _enabled ? (_) => _setPressed(false) : null,
          onTap: _enabled ? _toggle : null,
          onHorizontalDragStart: _enabled ? _onDragStart : null,
          onHorizontalDragUpdate: _enabled ? _onDragUpdate : null,
          onHorizontalDragEnd: _enabled
              ? (details) =>
                    _endDrag(_toUnits(details.velocity.pixelsPerSecond.dx))
              : null,
          onHorizontalDragCancel: _enabled ? () => _endDrag(0) : null,
          // 60x48 keeps the touch target comfortable around a smaller track.
          child: SizedBox(
            width: 60,
            height: 48,
            child: Center(
              child: Opacity(
                opacity: _enabled ? 1 : 0.4,
                child: CustomPaint(
                  size: _trackSize,
                  painter: _SwitchPainter(
                    position: _position,
                    press: _press,
                    activeTrack: widget.activeColor ?? theme.accent,
                    inactiveTrack: widget.inactiveColor ?? theme.track,
                    activeThumb: theme.onAccent,
                    inactiveThumb: theme.thumb,
                    shadow: theme.shadow,
                    focusRing: _focused ? theme.onSurface : null,
                    rtl: Directionality.of(context) == TextDirection.rtl,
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

class _SwitchPainter extends CustomPainter {
  _SwitchPainter({
    required this.position,
    required this.press,
    required this.activeTrack,
    required this.inactiveTrack,
    required this.activeThumb,
    required this.inactiveThumb,
    required this.shadow,
    required this.focusRing,
    required this.rtl,
  }) : super(repaint: Listenable.merge([position, press]));

  final Animation<double> position;
  final Animation<double> press;
  final Color activeTrack;
  final Color inactiveTrack;
  final Color activeThumb;
  final Color inactiveThumb;
  final Color shadow;
  final Color? focusRing;
  final bool rtl;

  @override
  void paint(Canvas canvas, Size size) {
    if (rtl) {
      canvas.translate(size.width, 0);
      canvas.scale(-1, 1);
    }
    const padding = _TactileSwitchState._padding;
    final t = position.value.clamp(0.0, 1.0);
    final track = RRect.fromRectAndRadius(
      Offset.zero & size,
      Radius.circular(size.height / 2),
    );
    canvas.drawRRect(
      track,
      Paint()..color = Color.lerp(inactiveTrack, activeTrack, t)!,
    );
    if (focusRing != null) {
      canvas.drawRRect(
        track.inflate(3),
        Paint()
          ..color = focusRing!
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2,
      );
    }

    final diameter = size.height - padding * 2;
    // Pressing widens the thumb; overshooting an end squashes it on the wall.
    final overshoot = (position.value - t).abs() * _TactileSwitchState._travel;
    final width = (diameter + 5 * press.value - overshoot).clamp(
      diameter * 0.7,
      diameter * 1.4,
    );
    final left = padding + (size.width - padding * 2 - width) * t;
    final thumb = RRect.fromRectAndRadius(
      Rect.fromLTWH(left, padding, width, diameter),
      Radius.circular(diameter / 2),
    );
    canvas.drawRRect(
      thumb.shift(const Offset(0, 1)),
      Paint()
        ..color = shadow
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 2),
    );
    canvas.drawRRect(
      thumb,
      Paint()..color = Color.lerp(inactiveThumb, activeThumb, t)!,
    );
  }

  @override
  bool shouldRepaint(_SwitchPainter old) =>
      old.activeTrack != activeTrack ||
      old.inactiveTrack != inactiveTrack ||
      old.activeThumb != activeThumb ||
      old.inactiveThumb != inactiveThumb ||
      old.shadow != shadow ||
      old.focusRing != focusRing ||
      old.rtl != rtl;
}
