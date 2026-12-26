// ---nihi
// title: Spring Nav Bar
// description: A bottom navigation bar whose highlight stretches to the new tab and unfolds its label.
// category: navigation
// tags: bottom navigation, tab bar, nav bar, tabs, app shell, badge
// use: Two to five top-level screens of an app.
// avoid: The tabs filter one screen. Use Spring Tabs or Scroll Tab Bar.
// keys: Arrow Left or Right = Moves between destinations | Tab = Moves into and out of the bar | Enter or Space = Goes to the focused one
// a11y: Every destination is announced as a tab with its selected state and badge.
// motion: The picked item widens around its label while the others give up room.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// One destination of a [SpringNavBar].
@immutable
class NavBarItem {
  /// Creates a destination.
  const NavBarItem({
    required this.icon,
    required this.label,
    this.selectedIcon,
    this.badge = 0,
  });

  /// Icon while another destination is open.
  final IconData icon;

  /// Icon while this one is open. Defaults to [icon].
  final IconData? selectedIcon;

  /// One short word.
  final String label;

  /// Number of new things. Zero hides the badge.
  final int badge;
}

/// A bar for the bottom of the main screens.
///
/// ```dart
/// Scaffold(
///   bottomNavigationBar: SpringNavBar(
///     index: index,
///     onChanged: (value) => setState(() => index = value),
///     items: const [
///       NavBarItem(icon: Icons.home_outlined, label: 'Home'),
///       NavBarItem(icon: Icons.search, label: 'Search'),
///     ],
///   ),
/// )
/// ```
class SpringNavBar extends StatelessWidget {
  /// Creates a navigation bar.
  const SpringNavBar({
    super.key,
    required this.items,
    required this.index,
    required this.onChanged,
  });

  /// The destinations.
  final List<NavBarItem> items;

  /// The open destination.
  final int index;

  /// Called with the index of the requested destination.
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return DecoratedBox(
      decoration: BoxDecoration(
        color: theme.surface,
        border: Border(top: BorderSide(color: theme.line)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: ArrowKeyGroup(
            axis: Axis.horizontal,
            child: Row(
              children: [
                for (final (i, item) in items.indexed)
                  SpringBuilder(
                    value: i == index ? 1 : 0,
                    spring: theme.bouncy,
                    builder: (context, t, _) => Flexible(
                      flex: (1000 + 900 * t.clamp(0.0, 1.2)).round(),
                      fit: FlexFit.tight,
                      child: _destination(context, theme, i, item, t),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _destination(
    BuildContext context,
    NiHiTheme theme,
    int i,
    NavBarItem item,
    double t,
  ) {
    final on = t.clamp(0.0, 1.0);
    final color = Color.lerp(theme.muted, theme.onAccent, on)!;
    return Pressable(
      onTap: () => onChanged(i),
      semanticLabel: item.label,
      semanticValue: item.badge > 0 ? '${item.badge} new' : null,
      selected: i == index,
      radius: 24,
      scale: 0.94,
      haptics: i != index,
      child: Container(
        height: 48,
        padding: const EdgeInsets.symmetric(horizontal: 8),
        decoration: BoxDecoration(
          color: theme.accent.withValues(alpha: on),
          borderRadius: BorderRadius.circular(24),
        ),
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Stack(
                clipBehavior: Clip.none,
                children: [
                  Icon(
                    i == index ? item.selectedIcon ?? item.icon : item.icon,
                    color: color,
                  ),
                  if (item.badge > 0)
                    PositionedDirectional(
                      end: -2,
                      top: -2,
                      child: Container(
                        width: 10,
                        height: 10,
                        decoration: BoxDecoration(
                          color: theme.danger,
                          shape: BoxShape.circle,
                          border: Border.all(color: theme.surface, width: 1.5),
                        ),
                      ),
                    ),
                ],
              ),
              ClipRect(
                child: Align(
                  alignment: AlignmentDirectional.centerStart,
                  widthFactor: on,
                  child: Opacity(
                    opacity: on,
                    child: Padding(
                      padding: const EdgeInsetsDirectional.only(start: 8),
                      child: Text(
                        item.label,
                        style: TextStyle(
                          color: color,
                          fontSize: 15,
                          fontWeight: FontWeight.w500,
                        ),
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
