// ---nihi
// title: Password Field
// description: A password field with a reveal button and a strength meter that names what is still missing.
// category: inputs
// tags: password, strength, reveal, sign up, login, security, form
// use: Creating a password. Turn the meter off for signing in.
// avoid: You can offer passkeys or a sign-in link instead.
// keys: Tab = Moves to the reveal button
// a11y: The next missing rule is written out and announced, so strength does not depend on color.
// motion: The meter's bars fill one by one with a spring.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';
import 'spring_icon_button.dart';
import 'spring_text_field.dart';

/// One requirement of a [PasswordField].
@immutable
class PasswordRule {
  /// Creates a rule from a [hint] shown while [passes] is false.
  const PasswordRule(this.hint, this.passes);

  /// What to do, such as "Add a number".
  final String hint;

  /// Whether a password meets the rule.
  final bool Function(String password) passes;

  /// Length, number, mixed case and symbol.
  static final List<PasswordRule> defaults = [
    PasswordRule('Use at least 10 characters', (p) => p.length >= 10),
    PasswordRule('Add a number', (p) => p.contains(RegExp(r'\d'))),
    PasswordRule(
      'Mix upper and lower case',
      (p) => p.toUpperCase() != p && p.toLowerCase() != p,
    ),
    PasswordRule('Add a symbol', (p) => p.contains(RegExp(r'[^\w\s]'))),
  ];
}

/// A field for a new or existing password.
///
/// ```dart
/// PasswordField(
///   controller: password,
///   onChanged: (value, strong) => setState(() => canSubmit = strong),
/// )
/// ```
class PasswordField extends StatefulWidget {
  /// Creates a password field.
  const PasswordField({
    super.key,
    this.controller,
    this.label = 'Password',
    this.showStrength = true,
    this.rules,
    this.strongText = 'Strong password',
    this.onChanged,
  });

  /// Holds the text.
  final TextEditingController? controller;

  /// Names the field.
  final String label;

  /// Whether to show the meter.
  final bool showStrength;

  /// What the meter checks, in the order the hints appear. Defaults to
  /// [PasswordRule.defaults].
  final List<PasswordRule>? rules;

  /// Shown once every rule passes.
  final String strongText;

  /// Called with the password and whether every rule passes.
  final void Function(String password, bool strong)? onChanged;

  @override
  State<PasswordField> createState() => _PasswordFieldState();
}

class _PasswordFieldState extends State<PasswordField> {
  bool _visible = false;
  late String _text = widget.controller?.text ?? '';

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final rules = widget.rules ?? PasswordRule.defaults;
    final met = rules.where((rule) => rule.passes(_text)).length;
    final missing = rules.where((rule) => !rule.passes(_text)).firstOrNull;
    final color = missing == null
        ? theme.success
        : met * 2 >= rules.length
        ? theme.warning
        : theme.danger;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SpringTextField(
          label: widget.label,
          controller: widget.controller,
          obscureText: !_visible,
          autofillHints: [
            widget.showStrength
                ? AutofillHints.newPassword
                : AutofillHints.password,
          ],
          onChanged: (text) {
            setState(() => _text = text);
            widget.onChanged?.call(
              text,
              rules.every((rule) => rule.passes(text)),
            );
          },
          suffix: SpringIconButton(
            icon: Icons.visibility_outlined,
            selectedIcon: Icons.visibility_off_outlined,
            semanticLabel: _visible ? 'Hide password' : 'Show password',
            filled: false,
            onPressed: () => setState(() => _visible = !_visible),
          ),
        ),
        if (widget.showStrength) ...[
          const SizedBox(height: 12),
          Row(
            spacing: 5,
            children: [
              for (var i = 0; i < rules.length; i++)
                Expanded(
                  child: SpringBuilder(
                    value: i < met ? 1 : 0,
                    builder: (context, t, _) => ClipRRect(
                      borderRadius: BorderRadius.circular(3),
                      child: Container(
                        height: 5,
                        color: theme.fill,
                        alignment: AlignmentDirectional.centerStart,
                        child: FractionallySizedBox(
                          widthFactor: t.clamp(0.0, 1.0),
                          heightFactor: 1,
                          child: ColoredBox(color: color),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 8),
          Semantics(
            liveRegion: _text.isNotEmpty,
            child: Text(
              missing?.hint ?? widget.strongText,
              style: TextStyle(
                color: missing == null ? theme.success : theme.muted,
                fontSize: 14,
              ),
            ),
          ),
        ],
      ],
    );
  }
}
