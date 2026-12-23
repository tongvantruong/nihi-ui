// ---nihi
// title: Page Dots
// description: Page dots where the current one becomes a pill that follows the finger between pages.
// category: navigation
// tags: page indicator, dots, carousel, pager, onboarding, pagination
// use: Under a pager or carousel with up to about eight pages.
// avoid: The steps have names or must be done in order. Use Step Indicator.
// a11y: Read as "page 2 of 4". Swiping up or down with a screen reader changes the page.
// motion: The pill's width flows from one dot to the next as the page moves.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';

/// Dots that follow a [PageController].
///
/// ```dart
/// PageDots(controller: pages, count: 4)
/// ```
class PageDots extends StatelessWidget {
  /// Creates the dots.
  const PageDots({
    super.key,
    required this.controller,
    required this.count,
    this.color,
  });

  /// The controller of the page view.
  final PageController controller;

  /// Number of pages.
  final int count;

  /// Color of the pill. Defaults to [NiHiTheme.accent].
  final Color? color;

  double get _page {
    if (!controller.hasClients || !controller.position.haveDimensions) {
      return controller.initialPage.toDouble();
    }
    return (controller.page ?? 0).clamp(0, count - 1);
  }

  void _go(BuildContext context, int page) {
    if (MediaQuery.disableAnimationsOf(context)) {
      controller.jumpToPage(page);
    } else {
      controller.animateToPage(
        page,
        duration: const Duration(milliseconds: 380),
        curve: Curves.easeOutCubic,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final at = _page;
        final page = at.round();
        String text(int page) => 'Page ${page + 1} of $count';
        return Semantics(
          value: text(page),
          increasedValue: page < count - 1 ? text(page + 1) : null,
          decreasedValue: page > 0 ? text(page - 1) : null,
          onIncrease: page < count - 1 ? () => _go(context, page + 1) : null,
          onDecrease: page > 0 ? () => _go(context, page - 1) : null,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (var i = 0; i < count; i++)
                Builder(
                  builder: (context) {
                    final near = (1 - (at - i).abs()).clamp(0.0, 1.0);
                    return Container(
                      width: 8 + 18 * near,
                      height: 8,
                      margin: const EdgeInsets.all(3.5),
                      decoration: BoxDecoration(
                        color: Color.lerp(
                          theme.onSurface.withValues(alpha: 0.24),
                          color ?? theme.accent,
                          near,
                        ),
                        borderRadius: BorderRadius.circular(4),
                      ),
                    );
                  },
                ),
            ],
          ),
        );
      },
    );
  }
}
