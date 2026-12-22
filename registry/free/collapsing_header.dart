// ---nihi
// title: Collapsing Header
// description: A large title that shrinks into the app bar while scrolling, over a picture that stretches when pulled.
// category: navigation
// tags: app bar, large title, sliver, header, parallax, profile, stretch
// use: Profile, album and article screens with a picture or a large title.
// avoid: The screen is a form or does not scroll.
// a11y: The title is one heading that stays readable at every scroll position.
// motion: Driven by the scroll position, so it never moves on its own.
// ---

import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

import '../theme/nihi_theme.dart';

/// The first sliver of a [CustomScrollView].
///
/// ```dart
/// CustomScrollView(
///   physics: const BouncingScrollPhysics(),
///   slivers: [
///     CollapsingHeader(
///       title: 'Night drives',
///       background: Image.asset('cover.jpg', fit: BoxFit.cover),
///       leading: const BackButton(),
///     ),
///     SliverList.builder(itemBuilder: buildSong),
///   ],
/// )
/// ```
class CollapsingHeader extends StatelessWidget {
  /// Creates a header.
  const CollapsingHeader({
    super.key,
    required this.title,
    this.background,
    this.leading,
    this.actions = const [],
    this.expandedHeight = 240,
    this.color,
    this.foreground,
  });

  /// The heading.
  final String title;

  /// Fills the open header and fades as it closes.
  final Widget? background;

  /// Stays at the start of the bar, such as a back button.
  final Widget? leading;

  /// Stay at the end of the bar.
  final List<Widget> actions;

  /// Height at rest.
  final double expandedHeight;

  /// Color of the closed bar. Defaults to [NiHiTheme.surface].
  final Color? color;

  /// Title color over the [background]. Defaults to [NiHiTheme.onSurface].
  final Color? foreground;

  @override
  Widget build(BuildContext context) => SliverPersistentHeader(
    pinned: true,
    delegate: _HeaderDelegate(this, MediaQuery.paddingOf(context).top),
  );
}

class _HeaderDelegate extends SliverPersistentHeaderDelegate {
  _HeaderDelegate(this.header, this.top);

  final CollapsingHeader header;
  final double top;

  @override
  double get minExtent => top + 60;
  @override
  double get maxExtent => top + header.expandedHeight;
  @override
  OverScrollHeaderStretchConfiguration get stretchConfiguration =>
      OverScrollHeaderStretchConfiguration();

  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlaps) {
    final theme = NiHiTheme.of(context);
    final t = (shrinkOffset / (maxExtent - minExtent)).clamp(0.0, 1.0);
    final late = Curves.easeIn.transform(t);
    return ColoredBox(
      color: header.color ?? theme.surface,
      child: Stack(
        fit: StackFit.expand,
        children: [
          if (header.background != null)
            Opacity(
              opacity: 1 - late,
              child: ClipRect(
                child: Transform.translate(
                  offset: Offset(0, shrinkOffset * 0.3),
                  child: header.background,
                ),
              ),
            ),
          PositionedDirectional(
            start: lerpDouble(20, header.leading == null ? 20 : 60, t),
            end: lerpDouble(20, 20.0 + header.actions.length * 48, t),
            bottom: lerpDouble(18, 0, t),
            height: lerpDouble(80, 60, t),
            child: Align(
              alignment: Alignment.lerp(
                Alignment.bottomLeft,
                Alignment.centerLeft,
                t,
              )!.resolveFor(Directionality.of(context)),
              child: Semantics(
                header: true,
                child: Text(
                  header.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textScaler: MediaQuery.textScalerOf(
                    context,
                  ).clamp(maxScaleFactor: 1.5),
                  style: TextStyle(
                    color: Color.lerp(
                      header.foreground ?? theme.onSurface,
                      theme.onSurface,
                      late,
                    ),
                    fontSize: lerpDouble(36, 19, t),
                    letterSpacing: lerpDouble(-1.2, -0.2, t),
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ),
          ),
          Positioned(
            top: top,
            left: 6,
            right: 6,
            height: 60,
            child: Row(
              children: [?header.leading, const Spacer(), ...header.actions],
            ),
          ),
          Align(
            alignment: Alignment.bottomCenter,
            child: Container(
              height: 1,
              color: theme.line.withValues(alpha: theme.line.a * late),
            ),
          ),
        ],
      ),
    );
  }

  @override
  bool shouldRebuild(_HeaderDelegate old) =>
      old.header != header || old.top != top;
}

extension on Alignment {
  /// Mirrors a left alignment for right-to-left text.
  Alignment resolveFor(TextDirection direction) =>
      direction == TextDirection.rtl ? Alignment(-x, y) : this;
}
