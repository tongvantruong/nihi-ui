// ---nihi
// title: Spring Alert
// description: A centered alert that asks one question and pops in with a bounce, with an icon and clear buttons.
// category: overlays
// tags: alert, dialog, confirm, modal, warning, delete, question
// use: A decision that has to be made before anything else, such as deleting an account.
// avoid: You only want to report a result. Use Toast Stack. | The dialog belongs to one button. Use Morph Dialog.
// keys: Tab = Moves between the buttons | Escape = Cancels
// a11y: Announced as an alert with its title, and focus stays inside until it closes.
// motion: Scales up from 86% with a small overshoot and fades out quickly.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';
import 'spring_button.dart';

/// Asks a question and returns true when it is confirmed.
///
/// ```dart
/// final delete = await showSpringAlert(
///   context: context,
///   title: 'Delete this album?',
///   message: 'Its 48 photos stay in your library.',
///   confirmLabel: 'Delete album',
///   destructive: true,
/// );
/// ```
Future<bool> showSpringAlert({
  required BuildContext context,
  required String title,
  String? message,
  IconData? icon,
  String confirmLabel = 'OK',
  String? cancelLabel = 'Cancel',
  bool destructive = false,
}) async {
  final theme = NiHiTheme.of(context);
  final still = MediaQuery.disableAnimationsOf(context);
  final confirmed = await showGeneralDialog<bool>(
    context: context,
    useRootNavigator: false,
    barrierDismissible: cancelLabel != null,
    barrierLabel: cancelLabel ?? title,
    barrierColor: theme.scrim,
    transitionDuration: Duration(milliseconds: still ? 0 : 160),
    transitionBuilder: (context, animation, _, child) =>
        FadeTransition(opacity: animation, child: child),
    pageBuilder: (context, _, _) => SafeArea(
      child: Center(
        child: SpringBuilder(
          from: 0.86,
          value: 1,
          spring: theme.bouncy,
          builder: (context, scale, child) =>
              Transform.scale(scale: scale, child: child),
          child: Semantics(
            scopesRoute: true,
            namesRoute: true,
            explicitChildNodes: true,
            role: SemanticsRole.alertDialog,
            label: title,
            child: Container(
              width: 340,
              margin: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: theme.surface,
                borderRadius: BorderRadius.circular(theme.radiusLarge),
              ),
              child: Material(
                type: MaterialType.transparency,
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(22),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (icon != null) ...[
                        Icon(
                          icon,
                          size: 36,
                          color: destructive ? theme.danger : theme.accent,
                        ),
                        const SizedBox(height: 12),
                      ],
                      Text(
                        title,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: theme.onSurface,
                          fontSize: 21,
                          height: 1.25,
                          letterSpacing: -0.3,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      if (message != null) ...[
                        const SizedBox(height: 8),
                        Text(
                          message,
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            color: theme.muted,
                            fontSize: 16,
                            height: 1.4,
                          ),
                        ),
                      ],
                      const SizedBox(height: 22),
                      SpringButton(
                        label: confirmLabel,
                        expand: true,
                        style: destructive
                            ? SpringButtonStyle.danger
                            : SpringButtonStyle.primary,
                        onPressed: () => Navigator.pop(context, true),
                      ),
                      if (cancelLabel != null) ...[
                        const SizedBox(height: 6),
                        SpringButton(
                          label: cancelLabel,
                          expand: true,
                          style: SpringButtonStyle.ghost,
                          onPressed: () => Navigator.pop(context, false),
                        ),
                      ],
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
  return confirmed ?? false;
}
