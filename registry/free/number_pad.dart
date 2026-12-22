// ---nihi
// title: Number Pad
// description: A large in-app keypad for codes and amounts, with a delete key that repeats while held.
// category: inputs
// tags: keypad, number pad, pin, passcode, amount, calculator, payment
// use: Passcodes and payment screens, where the system keyboard would cover the content.
// avoid: The number sits in a form with other fields. Use the system number keyboard.
// keys: 0 to 9 = Types a digit | Backspace = Deletes one
// motion: Each key sinks and a soft circle flashes under it.
// ---

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';

/// A keypad that edits a string of digits.
///
/// ```dart
/// NumberPad(
///   value: code,
///   maxLength: 6,
///   onChanged: (value) => setState(() => code = value),
/// )
/// ```
class NumberPad extends StatefulWidget {
  /// Creates a keypad.
  const NumberPad({
    super.key,
    required this.value,
    required this.onChanged,
    this.maxLength = 12,
    this.leading,
  });

  /// The digits typed so far.
  final String value;

  /// Called with the new digits.
  final ValueChanged<String> onChanged;

  /// The most digits that can be typed.
  final int maxLength;

  /// Fills the empty spot beside zero, for example with a Face ID button.
  final Widget? leading;

  @override
  State<NumberPad> createState() => _NumberPadState();
}

class _NumberPadState extends State<NumberPad> {
  Timer? _repeat;

  @override
  void dispose() {
    _repeat?.cancel();
    super.dispose();
  }

  void _type(String digit) {
    if (widget.value.length < widget.maxLength) {
      widget.onChanged(widget.value + digit);
    }
  }

  void _delete() {
    if (widget.value.isEmpty) return;
    widget.onChanged(widget.value.substring(0, widget.value.length - 1));
  }

  KeyEventResult _onKey(FocusNode _, KeyEvent event) {
    if (event is KeyUpEvent) return KeyEventResult.ignored;
    if (event.logicalKey == LogicalKeyboardKey.backspace) {
      _delete();
      return KeyEventResult.handled;
    }
    final character = event.character;
    if (character == null || !RegExp(r'^\d$').hasMatch(character)) {
      return KeyEventResult.ignored;
    }
    _type(character);
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    Widget key(Widget child, String label, VoidCallback onTap) => Pressable(
      onTap: onTap,
      semanticLabel: label,
      radius: 32,
      scale: 0.88,
      haptics: true,
      child: Container(
        height: 62,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: theme.fill,
          borderRadius: BorderRadius.circular(31),
        ),
        child: child,
      ),
    );
    Widget digit(String value) => key(
      Text(
        value,
        textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.6),
        style: TextStyle(
          color: theme.onSurface,
          fontSize: 26,
          fontWeight: FontWeight.w500,
        ),
      ),
      value,
      () => _type(value),
    );
    final rows = [
      for (final digits in ['123', '456', '789'])
        [for (final value in digits.split('')) digit(value)],
      [
        widget.leading ?? const SizedBox(),
        digit('0'),
        Listener(
          onPointerDown: (_) =>
              _repeat = Timer(const Duration(milliseconds: 450), () {
                _repeat = Timer.periodic(
                  const Duration(milliseconds: 90),
                  (_) => _delete(),
                );
              }),
          onPointerUp: (_) => _repeat?.cancel(),
          onPointerCancel: (_) => _repeat?.cancel(),
          child: key(
            Icon(Icons.backspace_outlined, color: theme.onSurface),
            'Delete',
            _delete,
          ),
        ),
      ],
    ];
    return Focus(
      onKeyEvent: _onKey,
      child: Directionality(
        // Keypads keep 1 2 3 in the same order in every language.
        textDirection: TextDirection.ltr,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 320),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            spacing: 10,
            children: [
              for (final row in rows)
                Row(
                  spacing: 10,
                  children: [for (final child in row) Expanded(child: child)],
                ),
            ],
          ),
        ),
      ),
    );
  }
}
