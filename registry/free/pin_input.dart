// ---nihi
// title: Pin Input
// description: Boxes for a one-time code. Digits pop in as you type or paste, and a wrong code shakes.
// category: inputs
// tags: pin, otp, verification code, one-time code, form, input, shake
// use: One-time codes of four to eight digits.
// avoid: Passwords. Use Password Field.
// keys: Digits = Fill the boxes | Backspace = Clears the last one
// a11y: One text field for screen readers, with support for codes from messages.
// motion: Digits pop in, and a wrong code shakes the row.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// A field for a short numeric code.
///
/// One real text field sits behind the boxes, so paste, autofill of texted
/// codes, hardware keyboards and screen readers all work as usual.
///
/// Set [errorText] to reject a code: the boxes shake and show the message.
///
/// ```dart
/// PinInput(
///   length: 6,
///   semanticLabel: 'Verification code',
///   errorText: rejected ? 'That code is not right' : null,
///   onChanged: (_) => setState(() => rejected = false),
///   onCompleted: verify,
/// )
/// ```
class PinInput extends StatefulWidget {
  /// Creates a code field.
  const PinInput({
    super.key,
    this.length = 6,
    required this.semanticLabel,
    this.onChanged,
    this.onCompleted,
    this.errorText,
    this.obscure = false,
    this.controller,
    this.autofocus = false,
  }) : assert(length > 0);

  /// Number of digits.
  final int length;

  /// What the code is, read by screen readers.
  final String semanticLabel;

  /// Called on every change.
  final ValueChanged<String>? onChanged;

  /// Called when the last digit is filled in.
  final ValueChanged<String>? onCompleted;

  /// A message under the boxes. Going from null to a message also shakes.
  final String? errorText;

  /// Whether to show dots instead of digits.
  final bool obscure;

  /// Optional access to the text, for example to clear it.
  final TextEditingController? controller;

  /// Whether to request focus when first built.
  final bool autofocus;

  @override
  State<PinInput> createState() => _PinInputState();
}

class _PinInputState extends State<PinInput>
    with SingleTickerProviderStateMixin {
  TextEditingController? _ownController;
  final FocusNode _focus = FocusNode();

  /// Sideways offset in pixels.
  late final AnimationController _shake = AnimationController.unbounded(
    vsync: this,
  );

  TextEditingController get _text =>
      widget.controller ?? (_ownController ??= TextEditingController());

  @override
  void didUpdateWidget(PinInput oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.errorText != null || widget.errorText == null) return;
    final theme = NiHiTheme.of(context);
    if (theme.haptics) HapticFeedback.heavyImpact();
    if (MediaQuery.disableAnimationsOf(context)) return;
    // A push from rest: the spring swings past zero and settles again.
    _shake.springTo(
      0,
      SpringDescription(
        mass: 1,
        stiffness: theme.bouncy.stiffness * 4,
        damping: 14,
      ),
      velocity: 560,
    );
  }

  @override
  void dispose() {
    _ownController?.dispose();
    _focus.dispose();
    _shake.dispose();
    super.dispose();
  }

  void _onChanged(String value) {
    widget.onChanged?.call(value);
    if (value.length == widget.length) widget.onCompleted?.call(value);
  }

  Widget _buildBox(NiHiTheme theme, String value, int i) {
    final error = widget.errorText != null;
    // Once every digit is filled in, the last box stays highlighted.
    final active =
        _focus.hasFocus && i == value.length.clamp(0, widget.length - 1);
    return AnimatedContainer(
      duration: const Duration(milliseconds: 120),
      width: 48,
      height: 58,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: theme.surface,
        borderRadius: BorderRadius.circular(theme.radiusMedium * 0.75),
        border: Border.all(
          color: error
              ? Theme.of(context).colorScheme.error
              : active
              ? theme.accent
              : theme.track,
          width: active || error ? 2 : 1,
        ),
      ),
      child: i < value.length
          ? _Pop(
              key: ValueKey('$i${value[i]}'),
              child: Text(
                widget.obscure ? '•' : value[i],
                maxLines: 1,
                style: TextStyle(
                  color: theme.onSurface,
                  fontSize: 24,
                  height: 1.2,
                  fontWeight: FontWeight.w500,
                ),
              ),
            )
          : null,
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final error = widget.errorText;
    return Material(
      type: MaterialType.transparency,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Stack(
            children: [
              ExcludeSemantics(
                child: AnimatedBuilder(
                  animation: Listenable.merge([_shake, _text, _focus]),
                  builder: (context, _) => Transform.translate(
                    offset: Offset(_shake.value, 0),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      textDirection: TextDirection.ltr,
                      spacing: 8,
                      children: [
                        for (var i = 0; i < widget.length; i++)
                          Flexible(child: _buildBox(theme, _text.text, i)),
                      ],
                    ),
                  ),
                ),
              ),
              Positioned.fill(
                // Invisible, but it still receives taps, keys and semantics.
                child: Opacity(
                  opacity: 0,
                  alwaysIncludeSemantics: true,
                  child: Semantics(
                    label: widget.semanticLabel,
                    child: TextField(
                      controller: _text,
                      focusNode: _focus,
                      autofocus: widget.autofocus,
                      expands: true,
                      maxLines: null,
                      keyboardType: TextInputType.number,
                      textInputAction: TextInputAction.done,
                      autofillHints: const [AutofillHints.oneTimeCode],
                      inputFormatters: [
                        FilteringTextInputFormatter.digitsOnly,
                        LengthLimitingTextInputFormatter(widget.length),
                      ],
                      // Editing always happens at the end of the code.
                      onTap: () => _text.selection = TextSelection.collapsed(
                        offset: _text.text.length,
                      ),
                      onChanged: _onChanged,
                    ),
                  ),
                ),
              ),
            ],
          ),
          if (error != null)
            Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Semantics(
                liveRegion: true,
                child: Text(
                  error,
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Scales its child in once, when first shown.
class _Pop extends StatefulWidget {
  const _Pop({super.key, required this.child});

  final Widget child;

  @override
  State<_Pop> createState() => _PopState();
}

class _PopState extends State<_Pop> with SingleTickerProviderStateMixin {
  late final AnimationController _scale = AnimationController.unbounded(
    vsync: this,
    value: 0.4,
  );
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    _scale.springTo(
      1,
      NiHiTheme.of(context).bouncy,
      animate: !MediaQuery.disableAnimationsOf(context),
    );
  }

  @override
  void dispose() {
    _scale.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ScaleTransition(
    scale: _scale,
    child: FittedBox(fit: BoxFit.scaleDown, child: widget.child),
  );
}
