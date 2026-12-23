// ---nihi
// title: Avatar Stack
// description: Overlapping avatars that fan out when tapped, with a counter for everyone who doesn't fit.
// category: display
// tags: avatars, group, members, team, attendees, facepile, participants
// use: Showing who shares a trip, document or chat.
// avoid: People need to find one name. Show a list.
// keys: Enter or Space = Spreads or gathers the avatars
// a11y: Read as one sentence with the names.
// motion: Avatars slide apart with a spring and gather again on the next tap.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_avatar.dart';
import 'spring_builder.dart';

/// A pile of [SpringAvatar]s.
///
/// ```dart
/// AvatarStack(names: ['Mara Lind', 'Theo Park', 'Ines Rocha'])
/// ```
class AvatarStack extends StatefulWidget {
  /// Creates a stack.
  const AvatarStack({
    super.key,
    required this.names,
    this.images = const {},
    this.max = 4,
    this.size = 44,
  });

  /// Everyone in the group.
  final List<String> names;

  /// Photos by name.
  final Map<String, ImageProvider> images;

  /// How many avatars are drawn before the counter.
  final int max;

  /// Diameter of each avatar.
  final double size;

  @override
  State<AvatarStack> createState() => _AvatarStackState();
}

class _AvatarStackState extends State<AvatarStack> {
  bool _spread = false;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final shown = widget.names.take(widget.max).toList();
    final hidden = widget.names.length - shown.length;
    final size = widget.size;
    final count = shown.length + (hidden > 0 ? 1 : 0);
    Widget framed(Widget child) => Container(
      width: size,
      height: size,
      padding: const EdgeInsets.all(2),
      decoration: BoxDecoration(
        color: Theme.of(context).scaffoldBackgroundColor,
        shape: BoxShape.circle,
      ),
      child: child,
    );
    return Pressable(
      onTap: () => setState(() => _spread = !_spread),
      semanticLabel: shown.join(', ') + (hidden > 0 ? ' and $hidden more' : ''),
      radius: size / 2,
      child: SpringBuilder(
        value: _spread ? 1.04 : 0.68,
        spring: theme.bouncy,
        builder: (context, step, _) => SizedBox(
          width: size + size * step * (count - 1),
          height: size,
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              for (final (i, name) in shown.indexed)
                PositionedDirectional(
                  start: size * step * i,
                  child: framed(
                    SpringAvatar(
                      name: name,
                      image: widget.images[name],
                      size: size - 4,
                    ),
                  ),
                ),
              if (hidden > 0)
                PositionedDirectional(
                  start: size * step * shown.length,
                  child: framed(
                    Container(
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: theme.accent,
                        shape: BoxShape.circle,
                      ),
                      child: Text(
                        '+$hidden',
                        textScaler: TextScaler.noScaling,
                        style: TextStyle(
                          color: theme.onAccent,
                          fontSize: size * 0.32,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
