// ---nihi
// title: Pressable
// description: Makes anything tappable with a spring press, a focus ring, keyboard activation, haptics and correct button semantics.
// category: foundation
// tags: button, tap, press, gesture, inkwell, focus, accessibility, haptics
// use: A card, tile or custom shape should act as a button.
// avoid: You need an ordinary button. Spring Button already has sizes, styles and a loading state.
// keys: Enter or Space = Activates it | Tab = Moves focus to it
// motion: Shrinks to 96% while pressed and springs back. Reduced motion removes the shrink.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// A tappable area that gives way under the finger.
///
/// It draws nothing itself except a focus ring, so [child] decides the look.
/// Keep the child at least 44 by 44 pixels.
///
/// ```dart
/// Pressable(
///   semanticLabel: 'Open invoice',
///   onTap: openInvoice,
///   child: const InvoiceCard(),
/// )
/// ```
class Pressable extends StatefulWidget {
  /// Creates a pressable area. Pass a null [onTap] to disable it.
  const Pressable({
    super.key,
    required this.onTap,
    this.onLongPress,
    this.semanticLabel,
    this.semanticValue,
    this.selected,
    this.checked,
    this.toggled,
    this.expanded,
    this.inGroup = false,
    this.scale = 0.96,
    this.radius,
    this.haptics = false,
    this.focusNode,
    this.autofocus = false,
    required this.child,
  });

  /// Called on tap, Enter or Space. Null disables the area.
  final VoidCallback? onTap;

  /// Called after a long press.
  final VoidCallback? onLongPress;

  /// Read by screen readers instead of the text inside [child].
  final String? semanticLabel;

  /// Extra state read after the label, such as "3 of 5".
  final String? semanticValue;

  /// Announces a selected state, for tabs and list rows.
  final bool? selected;

  /// Announces a checked state, for checkboxes and radios.
  final bool? checked;

  /// Announces an on or off state, for toggles.
  final bool? toggled;

  /// Announces an open or closed state, for things that expand.
  final bool? expanded;

  /// Whether only one item of the group can be [checked], as with radios.
  final bool inGroup;

  /// Size while pressed, where 1 means no change.
  final double scale;

  /// Corner radius of the focus ring. Defaults to [NiHiTheme.radiusMedium].
  final double? radius;

  /// Whether a tap gives a light haptic tick.
  final bool haptics;

  /// Optional focus node for keyboard control.
  final FocusNode? focusNode;

  /// Whether to request focus when first built.
  final bool autofocus;

  /// The visible content.
  final Widget child;

  @override
  State<Pressable> createState() => _PressableState();
}

class _PressableState extends State<Pressable> {
  bool _pressed = false;
  bool _focused = false;

  bool get _enabled => widget.onTap != null;

  void _press(bool pressed) {
    if (_pressed != pressed && mounted) setState(() => _pressed = pressed);
  }

  void _tap() {
    if (widget.haptics && NiHiTheme.of(context).haptics) {
      HapticFeedback.selectionClick();
    }
    widget.onTap?.call();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final still = MediaQuery.disableAnimationsOf(context);
    final checkable = widget.checked != null || widget.toggled != null;
    return MergeSemantics(
      child: Semantics(
        button: !checkable,
        enabled: _enabled,
        label: widget.semanticLabel,
        value: widget.semanticValue,
        selected: widget.selected,
        checked: widget.checked,
        toggled: widget.toggled,
        expanded: widget.expanded,
        inMutuallyExclusiveGroup: widget.inGroup ? true : null,
        onTap: _enabled ? _tap : null,
        onLongPress: widget.onLongPress,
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
              onInvoke: (_) => _tap(),
            ),
          },
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            excludeFromSemantics: true,
            onTapDown: _enabled ? (_) => _press(true) : null,
            onTapUp: _enabled ? (_) => _press(false) : null,
            onTapCancel: _enabled ? () => _press(false) : null,
            onTap: _enabled ? _tap : null,
            onLongPress: widget.onLongPress,
            child: ExcludeSemantics(
              excluding: widget.semanticLabel != null,
              child: SpringBuilder(
                value: _pressed && !still ? widget.scale : 1,
                spring: _pressed ? theme.snappy : theme.bouncy,
                builder: (context, scale, child) =>
                    Transform.scale(scale: scale, child: child),
                child: DecoratedBox(
                  position: DecorationPosition.foreground,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(
                      widget.radius ?? theme.radiusMedium,
                    ),
                    border: _focused
                        ? Border.all(
                            color: theme.onSurface,
                            width: 2,
                            strokeAlign: BorderSide.strokeAlignOutside,
                          )
                        : null,
                  ),
                  child: widget.child,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
