// ---nihi
// title: Glass
// description: Frosted glass behind any floating surface: blurs what is behind it, tints it and lights its edge. Follows the theme's glass switch, so one setting restyles every component that uses it.
// category: foundation
// tags: glass, liquid glass, frosted, blur, translucent, backdrop, material, surface
// use: A toolbar, notification, search bar or sheet that floats over content.
// avoid: Cards and lists inside the page. Glass is for controls that float above content, and many blurs in a scrolling list are slow.
// a11y: Text on glass changes with what is behind it, so keep the tint strong enough. With "reduce transparency" (high contrast) on, it shows the solid tint.
// motion: None of its own.
// ---

import 'dart:ui' show ImageFilter;

import 'package:flutter/widgets.dart';

import '../theme/nihi_theme.dart';

/// Frosted glass behind [child] while [NiHiTheme.glass] is on (or [enabled]
/// is true): it blurs what is behind it, tints it with [tint] and draws a
/// bright edge. Otherwise it fills with [color], or nothing.
///
/// ```dart
/// NiHiGlass(
///   borderRadius: BorderRadius.circular(28),
///   color: theme.surface,
///   child: toolbar,
/// )
/// ```
class NiHiGlass extends StatelessWidget {
  /// Creates a glass surface.
  const NiHiGlass({
    super.key,
    required this.borderRadius,
    required this.child,
    this.color,
    this.tint,
    this.enabled,
    this.blur = 24,
  });

  /// Corners of the surface; the blur is clipped to them.
  final BorderRadius borderRadius;

  /// The content drawn on the glass.
  final Widget child;

  /// Solid fill used when glass is off. Defaults to no fill.
  final Color? color;

  /// See-through fill over the blur. Defaults to [NiHiTheme.glassTint].
  final Color? tint;

  /// Overrides [NiHiTheme.glass] for this surface.
  final bool? enabled;

  /// Blur strength of what is behind, in logical pixels.
  final double blur;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final glass = enabled ?? theme.glass;
    if (!glass) {
      return color == null
          ? child
          : DecoratedBox(
              decoration: BoxDecoration(
                color: color,
                borderRadius: borderRadius,
              ),
              child: child,
            );
    }
    final fill = tint ?? theme.glassTint;
    // High contrast (iOS "Reduce Transparency" and similar) asks for solid
    // surfaces, so the tint becomes opaque and nothing is blurred.
    if (MediaQuery.highContrastOf(context)) {
      return DecoratedBox(
        decoration: BoxDecoration(
          color: fill.withValues(alpha: 1),
          borderRadius: borderRadius,
        ),
        child: child,
      );
    }
    return ClipRRect(
      borderRadius: borderRadius,
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: blur, sigmaY: blur),
        child: DecoratedBox(
          decoration: BoxDecoration(
            borderRadius: borderRadius,
            border: Border.all(color: theme.glassEdge),
            // Lighter at the top, as if lit from above.
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [
                Color.alphaBlend(theme.glassEdge.withValues(alpha: 0.18), fill),
                fill,
              ],
            ),
          ),
          child: child,
        ),
      ),
    );
  }
}
