// ---nihi
// title: Inline Banner
// description: An information, success, warning or error message that unfolds in the page and can be dismissed.
// category: feedback
// tags: banner, alert, info, warning, error, success, notice, message
// use: A message that belongs to a part of the page and stays until it is handled.
// avoid: The message can disappear on its own. Use Toast Stack.
// keys: Tab = Moves to the action and the close button
// a11y: Announced when it appears. The icon has a word, so the kind of message doesn't depend on color.
// motion: Pushes the content below it down with a spring, and gives the space back.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// What an [InlineBanner] is about.
enum BannerKind {
  /// Something worth knowing.
  info('Information', Icons.info_outline_rounded),

  /// Something worked.
  success('Success', Icons.check_circle_outline_rounded),

  /// Something needs attention soon.
  warning('Warning', Icons.warning_amber_rounded),

  /// Something failed.
  error('Error', Icons.error_outline_rounded);

  const BannerKind(this.word, this.icon);

  /// Read by screen readers before the title.
  final String word;

  /// Drawn at the start.
  final IconData icon;
}

/// A message inside the page.
///
/// ```dart
/// InlineBanner(
///   visible: offline,
///   kind: BannerKind.warning,
///   title: 'You are offline',
///   message: 'Changes are sent when you reconnect.',
/// )
/// ```
class InlineBanner extends StatelessWidget {
  /// Creates a banner.
  const InlineBanner({
    super.key,
    required this.title,
    this.message,
    this.kind = BannerKind.info,
    this.visible = true,
    this.actionLabel,
    this.onAction,
    this.onDismiss,
  });

  /// What happened.
  final String title;

  /// What it means or what to do.
  final String? message;

  /// Sets the color and icon.
  final BannerKind kind;

  /// Whether it takes up space. Changes are animated.
  final bool visible;

  /// Text of the button under the message.
  final String? actionLabel;

  /// Called by the button.
  final VoidCallback? onAction;

  /// Shows a close button when set.
  final VoidCallback? onDismiss;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final color = switch (kind) {
      BannerKind.info => theme.onSurface,
      BannerKind.success => theme.success,
      BannerKind.warning => theme.warning,
      BannerKind.error => theme.danger,
    };
    return SpringBuilder(
      value: visible ? 1 : 0,
      builder: (context, t, child) => t <= 0.001 && !visible
          ? const SizedBox(width: double.infinity)
          : ClipRect(
              child: Align(
                heightFactor: t.clamp(0.0, 1.0),
                child: Opacity(opacity: t.clamp(0.0, 1.0), child: child),
              ),
            ),
      child: Semantics(
        container: true,
        liveRegion: true,
        child: Container(
          width: double.infinity,
          padding: const EdgeInsetsDirectional.only(start: 16, end: 4),
          decoration: BoxDecoration(
            color: Color.lerp(theme.surface, color, 0.07),
            borderRadius: BorderRadius.circular(theme.radiusMedium),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: const EdgeInsets.only(top: 14),
                child: Icon(
                  kind.icon,
                  color: color,
                  size: 22,
                  semanticLabel: kind.word,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: TextStyle(
                          color: theme.onSurface,
                          fontSize: 16,
                          height: 1.35,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      if (message != null)
                        Text(
                          message!,
                          style: TextStyle(
                            color: theme.muted,
                            fontSize: 15,
                            height: 1.4,
                          ),
                        ),
                      if (actionLabel != null)
                        Pressable(
                          onTap: onAction,
                          semanticLabel: actionLabel,
                          radius: 8,
                          child: ConstrainedBox(
                            constraints: const BoxConstraints(
                              minHeight: 44,
                              minWidth: 44,
                            ),
                            child: Align(
                              alignment: AlignmentDirectional.centerStart,
                              widthFactor: 1,
                              heightFactor: 1,
                              child: Text(
                                actionLabel!,
                                style: TextStyle(
                                  color: theme.onSurface,
                                  fontSize: 15,
                                  fontWeight: FontWeight.w600,
                                  decoration: TextDecoration.underline,
                                ),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              if (onDismiss != null)
                Pressable(
                  onTap: onDismiss,
                  semanticLabel: 'Dismiss',
                  radius: 22,
                  child: SizedBox.square(
                    dimension: 48,
                    child: Icon(
                      Icons.close_rounded,
                      size: 20,
                      color: theme.muted,
                    ),
                  ),
                )
              else
                const SizedBox(width: 12),
            ],
          ),
        ),
      ),
    );
  }
}
