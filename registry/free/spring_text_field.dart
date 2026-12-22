// ---nihi
// title: Spring Text Field
// description: A text field whose label floats up on focus and whose error slides in with a shake.
// category: inputs
// tags: text field, input, form, label, error, validation, email
// use: Any single line of text in a form.
// avoid: People type a code from a message. Use Pin Input. | They search. Use Search Field.
// keys: Tab = Moves to the next field
// a11y: The label stays visible after typing, and the error is announced when it appears.
// motion: The label springs above the text. A new error shakes the field once.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// A single-line text field with a floating label.
///
/// ```dart
/// SpringTextField(
///   label: 'Email',
///   controller: email,
///   error: emailError,
///   keyboardType: TextInputType.emailAddress,
/// )
/// ```
class SpringTextField extends StatefulWidget {
  /// Creates a text field.
  const SpringTextField({
    super.key,
    required this.label,
    this.controller,
    this.focusNode,
    this.helper,
    this.error,
    this.prefix,
    this.suffix,
    this.onChanged,
    this.onSubmitted,
    this.keyboardType,
    this.textInputAction,
    this.autofillHints,
    this.inputFormatters,
    this.obscureText = false,
    this.enabled = true,
  });

  /// Names the field, inside it and then above the text.
  final String label;

  /// Holds the text. One is created when left out.
  final TextEditingController? controller;

  /// Optional focus node.
  final FocusNode? focusNode;

  /// A hint under the field, hidden while there is an [error].
  final String? helper;

  /// What is wrong and how to fix it. Null means the text is fine.
  final String? error;

  /// Shown before the text.
  final Widget? prefix;

  /// Shown after the text, such as an icon button.
  final Widget? suffix;

  /// Called on every change.
  final ValueChanged<String>? onChanged;

  /// Called when the keyboard's action key is pressed.
  final ValueChanged<String>? onSubmitted;

  /// Which keyboard to show.
  final TextInputType? keyboardType;

  /// The keyboard's action key.
  final TextInputAction? textInputAction;

  /// Lets the system fill the field, for example with [AutofillHints.email].
  final Iterable<String>? autofillHints;

  /// Restricts what can be typed.
  final List<TextInputFormatter>? inputFormatters;

  /// Hides the text, for passwords.
  final bool obscureText;

  /// Whether the text can be changed.
  final bool enabled;

  @override
  State<SpringTextField> createState() => _SpringTextFieldState();
}

class _SpringTextFieldState extends State<SpringTextField> {
  TextEditingController? _ownController;
  FocusNode? _ownFocus;
  int _shakes = 0;

  TextEditingController get _controller =>
      widget.controller ?? (_ownController ??= TextEditingController());
  FocusNode get _focus => widget.focusNode ?? (_ownFocus ??= FocusNode());

  @override
  void didUpdateWidget(SpringTextField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.error != null && widget.error != oldWidget.error) _shakes++;
  }

  @override
  void dispose() {
    _ownController?.dispose();
    _ownFocus?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final scaler = MediaQuery.textScalerOf(context);
    final note = widget.error ?? widget.helper;
    return SpringBuilder(
      value: _shakes.toDouble(),
      spring: theme.snappy,
      builder: (context, t, child) => Transform.translate(
        offset: Offset(math.sin((t - _shakes) * math.pi * 6) * 8, 0),
        child: child,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ListenableBuilder(
            listenable: Listenable.merge([_controller, _focus]),
            builder: (context, _) {
              final focused = _focus.hasFocus;
              final up = focused || _controller.text.isNotEmpty;
              final border = widget.error != null
                  ? theme.danger
                  : focused
                  ? theme.accent
                  : theme.fill.withValues(alpha: 0);
              return AnimatedContainer(
                duration: const Duration(milliseconds: 160),
                constraints: BoxConstraints(minHeight: scaler.scale(18) + 42),
                padding: EdgeInsetsDirectional.only(
                  start: 16,
                  end: widget.suffix == null ? 16 : 6,
                ),
                decoration: BoxDecoration(
                  color: theme.fill,
                  borderRadius: BorderRadius.circular(theme.radiusMedium),
                  border: Border.all(color: border, width: 2),
                ),
                child: Row(
                  spacing: 10,
                  children: [
                    ?widget.prefix,
                    Expanded(
                      child: Stack(
                        alignment: AlignmentDirectional.centerStart,
                        children: [
                          IgnorePointer(
                            child: ExcludeSemantics(
                              child: SpringBuilder(
                                value: up ? 1 : 0,
                                spring: theme.snappy,
                                builder: (context, t, child) =>
                                    Transform.translate(
                                      offset: Offset(0, -scaler.scale(12) * t),
                                      child: Transform.scale(
                                        scale: 1 - 0.22 * t,
                                        alignment: AlignmentDirectional
                                            .centerStart
                                            .resolve(
                                              Directionality.of(context),
                                            ),
                                        child: child,
                                      ),
                                    ),
                                child: Text(
                                  widget.label,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    color: widget.error == null
                                        ? theme.muted
                                        : theme.danger,
                                    fontSize: 16,
                                  ),
                                ),
                              ),
                            ),
                          ),
                          Padding(
                            padding: EdgeInsets.only(top: scaler.scale(18)),
                            child: Semantics(
                              label: widget.label,
                              child: TextField(
                                controller: _controller,
                                focusNode: _focus,
                                enabled: widget.enabled,
                                onChanged: widget.onChanged,
                                onSubmitted: widget.onSubmitted,
                                keyboardType: widget.keyboardType,
                                textInputAction: widget.textInputAction,
                                autofillHints: widget.autofillHints,
                                inputFormatters: widget.inputFormatters,
                                obscureText: widget.obscureText,
                                cursorColor: theme.accent,
                                style: TextStyle(
                                  color: theme.onSurface,
                                  fontSize: 16,
                                ),
                                decoration: const InputDecoration(
                                  isDense: true,
                                  border: InputBorder.none,
                                  contentPadding: EdgeInsets.symmetric(
                                    vertical: 6,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    ?widget.suffix,
                  ],
                ),
              );
            },
          ),
          AnimatedSize(
            duration: MediaQuery.disableAnimationsOf(context)
                ? const Duration(milliseconds: 1)
                : const Duration(milliseconds: 180),
            curve: Curves.easeOutCubic,
            alignment: Alignment.topCenter,
            child: note == null
                ? const SizedBox(width: double.infinity)
                : Semantics(
                    liveRegion: widget.error != null,
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(16, 6, 16, 0),
                      child: Text(
                        note,
                        style: TextStyle(
                          color: widget.error == null
                              ? theme.muted
                              : theme.danger,
                          fontSize: 14,
                        ),
                      ),
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}
