// ---nihi
// title: NiHi UI Theme
// description: ThemeExtension holding the colors, radii, spring physics and haptics setting shared by every NiHi UI component.
// category: foundation
// tags: theme, tokens, colors, radius, spring, dark mode
// ---

import 'package:flutter/material.dart' show Brightness, Theme, ThemeExtension;
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

/// Design tokens shared by every NiHi UI component.
///
/// Registering it is optional: [NiHiTheme.of] falls back to [light] or
/// [dark] based on the ambient [Theme] brightness. Register a customized copy
/// to restyle every widget at once:
///
/// ```dart
/// MaterialApp(
///   theme: ThemeData(
///     extensions: [NiHiTheme.light.copyWith(accent: Colors.teal)],
///   ),
///   darkTheme: ThemeData(
///     brightness: Brightness.dark,
///     extensions: const [NiHiTheme.dark],
///   ),
/// );
/// ```
@immutable
class NiHiTheme extends ThemeExtension<NiHiTheme> {
  /// Creates a complete set of tokens. Prefer [copyWith] on [light] or [dark].
  const NiHiTheme({
    required this.accent,
    required this.onAccent,
    required this.surface,
    required this.onSurface,
    required this.muted,
    required this.track,
    required this.thumb,
    required this.scrim,
    required this.shadow,
    required this.danger,
    required this.success,
    required this.warning,
    required this.series,
    this.radiusSmall = 8,
    this.radiusMedium = 16,
    this.radiusLarge = 28,
    this.snappy = const SpringDescription(mass: 1, stiffness: 520, damping: 38),
    this.smooth = const SpringDescription(mass: 1, stiffness: 260, damping: 30),
    this.bouncy = const SpringDescription(mass: 1, stiffness: 380, damping: 20),
    this.haptics = true,
    this.glass = false,
  });

  /// Active fills: switch tracks, slider fills, primary emphasis.
  final Color accent;

  /// Content drawn on top of [accent]. Keep at least 4.5:1 contrast.
  ///
  /// [copyWith] picks it for a new [accent] when none is given: see
  /// [contentOn].
  final Color onAccent;

  /// White content on any fill where white reaches 3:1 (the floor for
  /// controls and large text), near black on paler fills.
  ///
  /// ```dart
  /// NiHiTheme.contentOn(const Color(0xFFE8593B)) // white
  /// NiHiTheme.contentOn(const Color(0xFFC6ADFF)) // near black
  /// ```
  static Color contentOn(Color fill) => fill.computeLuminance() > 0.3
      ? const Color(0xFF16181D)
      : const Color(0xFFFFFFFF);

  /// Background of dialogs, sheets and cards.
  final Color surface;

  /// Primary text and icons drawn on [surface].
  final Color onSurface;

  /// Secondary text on [surface]. Keep at least 4.5:1 contrast.
  final Color muted;

  /// Inactive control fills. Keep at least 3:1 contrast against [surface].
  final Color track;

  /// Handle color while a control is inactive.
  final Color thumb;

  /// Color laid over the page behind modal surfaces, including its opacity.
  final Color scrim;

  /// Shadow color of raised surfaces, including its opacity.
  final Color shadow;

  /// Destructive actions and errors. Draw [surface] on top of it.
  final Color danger;

  /// Finished and healthy states. Draw [surface] on top of it.
  final Color success;

  /// States that need attention. Draw [surface] on top of it.
  final Color warning;

  /// Chart colors in their fixed order. Neighbors stay distinguishable with
  /// color blindness, so assign them from the first and don't shuffle them.
  final List<Color> series;

  /// Quiet background of secondary buttons, fields and chips.
  Color get fill => onSurface.withValues(alpha: 0.07);

  /// Hairline around cards and between rows.
  Color get line => onSurface.withValues(alpha: 0.12);

  /// Corner radius for chips and other small elements.
  final double radiusSmall;

  /// Corner radius for buttons and cards.
  final double radiusMedium;

  /// Corner radius for dialogs and sheets.
  final double radiusLarge;

  /// Fast with almost no overshoot. For direct responses to a touch.
  final SpringDescription snappy;

  /// Calm with almost no overshoot. For large surfaces travelling far.
  final SpringDescription smooth;

  /// Visible overshoot. For small elements and released stretches.
  final SpringDescription bouncy;

  /// Whether components trigger [HapticFeedback].
  final bool haptics;

  /// Whether floating surfaces (toolbars, notifications, search bars) are
  /// frosted glass that blurs the content behind them, instead of solid
  /// [surface]. Off by default. Components that support it use [NiHiGlass].
  final bool glass;

  /// Tint of a glass surface: [surface], partly see-through.
  Color get glassTint => surface.withValues(alpha: 0.62);

  /// Bright hairline around a glass surface, like light catching its edge.
  Color get glassEdge => surface.computeLuminance() > 0.5
      ? const Color(0x99FFFFFF)
      : const Color(0x33FFFFFF);

  /// Default tokens for light mode.
  static const NiHiTheme light = NiHiTheme(
    accent: Color(0xFF16181D),
    onAccent: Color(0xFFFFFFFF),
    surface: Color(0xFFFFFFFF),
    onSurface: Color(0xFF14171A),
    muted: Color(0xFF59626B),
    track: Color(0xFF868E96),
    thumb: Color(0xFFFFFFFF),
    scrim: Color(0x800B0D0F),
    shadow: Color(0x330B0D0F),
    danger: Color(0xFFC2271D),
    success: Color(0xFF1A7440),
    warning: Color(0xFF8A5800),
    series: [
      Color(0xFF257DE0),
      Color(0xFFF47230),
      Color(0xFF00B894),
      Color(0xFFF2A600),
      Color(0xFFEE7FAC),
      Color(0xFF008A17),
    ],
  );

  /// Default tokens for dark mode.
  static const NiHiTheme dark = NiHiTheme(
    accent: Color(0xFFF4F5F6),
    onAccent: Color(0xFF16181D),
    surface: Color(0xFF1C2024),
    onSurface: Color(0xFFF2F4F5),
    muted: Color(0xFFA3ACB5),
    track: Color(0xFF7A838C),
    thumb: Color(0xFFFFFFFF),
    scrim: Color(0xB3000000),
    shadow: Color(0x80000000),
    danger: Color(0xFFFF8E84),
    success: Color(0xFF7BD79E),
    warning: Color(0xFFF1BE52),
    series: [
      Color(0xFF338CED),
      Color(0xFFE76624),
      Color(0xFF00A888),
      Color(0xFFD28E05),
      Color(0xFFE24D8B),
      Color(0xFF0AAC23),
    ],
  );

  /// The registered theme, or the default for the ambient brightness.
  static NiHiTheme of(BuildContext context) {
    final theme = Theme.of(context);
    return theme.extension<NiHiTheme>() ??
        (theme.brightness == Brightness.dark ? dark : light);
  }

  @override
  NiHiTheme copyWith({
    Color? accent,
    Color? onAccent,
    Color? surface,
    Color? onSurface,
    Color? muted,
    Color? track,
    Color? thumb,
    Color? scrim,
    Color? shadow,
    Color? danger,
    Color? success,
    Color? warning,
    List<Color>? series,
    double? radiusSmall,
    double? radiusMedium,
    double? radiusLarge,
    SpringDescription? snappy,
    SpringDescription? smooth,
    SpringDescription? bouncy,
    bool? haptics,
    bool? glass,
  }) {
    return NiHiTheme(
      accent: accent ?? this.accent,
      onAccent:
          onAccent ?? (accent == null ? this.onAccent : contentOn(accent)),
      surface: surface ?? this.surface,
      onSurface: onSurface ?? this.onSurface,
      muted: muted ?? this.muted,
      track: track ?? this.track,
      thumb: thumb ?? this.thumb,
      scrim: scrim ?? this.scrim,
      shadow: shadow ?? this.shadow,
      danger: danger ?? this.danger,
      success: success ?? this.success,
      warning: warning ?? this.warning,
      series: series ?? this.series,
      radiusSmall: radiusSmall ?? this.radiusSmall,
      radiusMedium: radiusMedium ?? this.radiusMedium,
      radiusLarge: radiusLarge ?? this.radiusLarge,
      snappy: snappy ?? this.snappy,
      smooth: smooth ?? this.smooth,
      bouncy: bouncy ?? this.bouncy,
      haptics: haptics ?? this.haptics,
      glass: glass ?? this.glass,
    );
  }

  @override
  NiHiTheme lerp(covariant NiHiTheme? other, double t) {
    if (other == null) return this;
    // Springs and flags have no meaningful midpoint, so they switch halfway.
    final nearest = t < 0.5 ? this : other;
    double mix(double a, double b) => a + (b - a) * t;
    return NiHiTheme(
      accent: Color.lerp(accent, other.accent, t)!,
      onAccent: Color.lerp(onAccent, other.onAccent, t)!,
      surface: Color.lerp(surface, other.surface, t)!,
      onSurface: Color.lerp(onSurface, other.onSurface, t)!,
      muted: Color.lerp(muted, other.muted, t)!,
      track: Color.lerp(track, other.track, t)!,
      thumb: Color.lerp(thumb, other.thumb, t)!,
      scrim: Color.lerp(scrim, other.scrim, t)!,
      shadow: Color.lerp(shadow, other.shadow, t)!,
      danger: Color.lerp(danger, other.danger, t)!,
      success: Color.lerp(success, other.success, t)!,
      warning: Color.lerp(warning, other.warning, t)!,
      series: nearest.series,
      radiusSmall: mix(radiusSmall, other.radiusSmall),
      radiusMedium: mix(radiusMedium, other.radiusMedium),
      radiusLarge: mix(radiusLarge, other.radiusLarge),
      snappy: nearest.snappy,
      smooth: nearest.smooth,
      bouncy: nearest.bouncy,
      haptics: nearest.haptics,
      glass: nearest.glass,
    );
  }
}

/// Spring helpers for controllers made with [AnimationController.unbounded].
extension NiHiSpring on AnimationController {
  /// Springs from the current value to [target].
  ///
  /// The motion starts at [velocity] (units per second), or at the
  /// controller's own velocity, so interrupting a running spring never causes
  /// a visible jump. With [animate] false the value is set immediately; pass
  /// `!MediaQuery.disableAnimationsOf(context)` to honor reduced motion.
  void springTo(
    double target,
    SpringDescription spring, {
    double? velocity,
    bool animate = true,
  }) {
    if (!animate) {
      value = target;
      return;
    }
    animateWith(
      SpringSimulation(
        spring,
        value,
        target,
        velocity ?? this.velocity,
        tolerance: const Tolerance(velocity: 0.01),
      ),
    );
  }
}
