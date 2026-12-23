// ---nihi
// title: Spring Button
// description: A button with four styles, three sizes, icons and a loading state that keeps its width.
// category: buttons
// tags: button, primary, secondary, ghost, danger, cta, submit, loading
// use: The main action of a screen, form or dialog.
// avoid: The action destroys data and needs a pause first. Use Hold Button. | The result should be shown in the button itself. Use Async Button.
// keys: Enter or Space = Presses the button
// a11y: The label stays readable to screen readers while loading, and the button is announced as busy. | Text and background keep at least 4.5:1 contrast in both themes.
// motion: Shrinks to 96% while pressed. The label fades into the spinner without changing the width.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';

/// How much a [SpringButton] stands out.
enum SpringButtonStyle {
  /// Filled with the accent color. Use one per screen.
  primary,

  /// Quiet fill, for the second choice.
  secondary,

  /// No fill, for the least important choice.
  ghost,

  /// Filled with the danger color, for destructive actions.
  danger,
}

/// Height and text size of a [SpringButton].
enum SpringButtonSize {
  /// 44 pixels high.
  small(44, 14, 14),

  /// 50 pixels high.
  medium(50, 20, 16),

  /// 58 pixels high.
  large(58, 26, 17);

  const SpringButtonSize(this.height, this.padding, this.fontSize);

  /// Smallest height. It grows with the user's text size.
  final double height;

  /// Space on either side.
  final double padding;

  /// Label size.
  final double fontSize;
}

/// A button that gives way under the finger.
///
/// ```dart
/// SpringButton(
///   label: 'Save changes',
///   loading: saving,
///   onPressed: save,
/// )
/// ```
class SpringButton extends StatelessWidget {
  /// Creates a button. Pass a null [onPressed] to disable it.
  const SpringButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.style = SpringButtonStyle.primary,
    this.size = SpringButtonSize.medium,
    this.icon,
    this.trailingIcon,
    this.loading = false,
    this.expand = false,
    this.focusNode,
  });

  /// The text. Start it with a verb.
  final String label;

  /// Called when pressed. Null disables the button.
  final VoidCallback? onPressed;

  /// How much it stands out.
  final SpringButtonStyle style;

  /// Height and text size.
  final SpringButtonSize size;

  /// Icon before the label.
  final IconData? icon;

  /// Icon after the label.
  final IconData? trailingIcon;

  /// Shows a spinner and ignores presses.
  final bool loading;

  /// Whether to fill the available width.
  final bool expand;

  /// Optional focus node for keyboard control.
  final FocusNode? focusNode;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final (background, foreground) = switch (style) {
      SpringButtonStyle.primary => (theme.accent, theme.onAccent),
      SpringButtonStyle.secondary => (theme.fill, theme.onSurface),
      SpringButtonStyle.ghost => (null, theme.onSurface),
      SpringButtonStyle.danger => (theme.danger, theme.surface),
    };
    final fade = MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 180);
    Widget glyph(IconData data) =>
        Icon(data, size: size.fontSize + 4, color: foreground);
    return Pressable(
      onTap: loading ? null : onPressed,
      semanticLabel: label,
      semanticValue: loading ? 'Loading' : null,
      radius: size.height / 2,
      focusNode: focusNode,
      child: Opacity(
        opacity: onPressed == null ? 0.45 : 1,
        child: Container(
          constraints: BoxConstraints(
            minHeight: size.height,
            minWidth: expand ? double.infinity : size.height,
          ),
          padding: EdgeInsets.symmetric(horizontal: size.padding, vertical: 8),
          decoration: BoxDecoration(
            color: background,
            borderRadius: BorderRadius.circular(size.height / 2),
          ),
          child: Stack(
            alignment: Alignment.center,
            children: [
              AnimatedOpacity(
                opacity: loading ? 0 : 1,
                duration: fade,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  mainAxisAlignment: MainAxisAlignment.center,
                  spacing: 8,
                  children: [
                    if (icon != null) glyph(icon!),
                    Flexible(
                      child: Text(
                        label,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: foreground,
                          fontSize: size.fontSize,
                          fontWeight: FontWeight.w500,
                          height: 1.25,
                        ),
                      ),
                    ),
                    if (trailingIcon != null) glyph(trailingIcon!),
                  ],
                ),
              ),
              if (loading)
                SizedBox.square(
                  dimension: size.fontSize + 4,
                  child: CircularProgressIndicator(
                    strokeWidth: 2.5,
                    strokeCap: StrokeCap.round,
                    color: foreground,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
