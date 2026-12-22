// ---nihi
// title: Avatar
// description: A round photo that falls back to colored initials, with a presence dot and an optional story ring.
// category: display
// tags: avatar, profile, user, photo, initials, presence, online, story
// use: Showing who wrote, owns or attends something.
// avoid: You show several people at once. Use Avatar Stack.
// a11y: Read as the person's name and presence, not as an image.
// motion: The photo fades in over the initials. The presence dot springs in.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// Whether a person can be reached.
enum Presence {
  /// Using the app now.
  online,

  /// Signed in, not looking.
  away,

  /// Signed out.
  offline,
}

/// A person's picture.
///
/// ```dart
/// SpringAvatar(
///   name: 'Mara Lind',
///   image: NetworkImage(user.photoUrl),
///   presence: Presence.online,
/// )
/// ```
class SpringAvatar extends StatelessWidget {
  /// Creates an avatar.
  const SpringAvatar({
    super.key,
    required this.name,
    this.image,
    this.size = 48,
    this.presence,
    this.ring = false,
  });

  /// Used for the initials, their color and screen readers.
  final String name;

  /// The photo. Initials are shown while it loads or when it fails.
  final ImageProvider? image;

  /// Diameter.
  final double size;

  /// Shows a dot when set.
  final Presence? presence;

  /// Draws a ring, for an unseen story.
  final bool ring;

  /// Always gives the same name the same color.
  static Color colorOf(String name) {
    final hash = name.codeUnits.fold(7, (h, unit) => (h * 31 + unit) & 0xFFFF);
    return HSLColor.fromAHSL(1, hash % 360, 0.42, 0.34).toColor();
  }

  String get _initials {
    final words = name.trim().split(RegExp(r'\s+'));
    return [
      for (final word in [words.first, if (words.length > 1) words.last])
        if (word.isNotEmpty) word.characters.first.toUpperCase(),
    ].join();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final gap = ring ? size * 0.09 : 0.0;
    final dot = size * 0.28;
    return Semantics(
      label: [name, ?presence?.name].join(', '),
      excludeSemantics: true,
      child: SizedBox.square(
        dimension: size,
        child: Stack(
          fit: StackFit.expand,
          children: [
            Container(
              padding: EdgeInsets.all(gap),
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: ring
                    ? Border.all(color: theme.accent, width: size * 0.05)
                    : null,
              ),
              child: ClipOval(
                child: ColoredBox(
                  color: colorOf(name),
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      Center(
                        child: Text(
                          _initials,
                          textScaler: TextScaler.noScaling,
                          style: TextStyle(
                            color: const Color(0xFFFFFFFF),
                            fontSize: (size - gap * 2) * 0.38,
                            height: 1,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                      if (image != null)
                        Image(
                          image: image!,
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => const SizedBox(),
                          frameBuilder: (_, child, frame, now) => now
                              ? child
                              : AnimatedOpacity(
                                  opacity: frame == null ? 0 : 1,
                                  duration: const Duration(milliseconds: 260),
                                  child: child,
                                ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
            if (presence != null)
              PositionedDirectional(
                end: 0,
                bottom: 0,
                child: SpringBuilder(
                  from: 0,
                  value: 1,
                  spring: theme.bouncy,
                  builder: (context, t, child) =>
                      Transform.scale(scale: t, child: child),
                  child: Container(
                    width: dot,
                    height: dot,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: theme.surface,
                        width: size * 0.045,
                      ),
                      color: switch (presence!) {
                        Presence.online => theme.success,
                        Presence.away => theme.warning,
                        Presence.offline => theme.track,
                      },
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
