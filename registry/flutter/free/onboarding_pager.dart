// ---nihi
// title: Onboarding Pager
// description: Welcome pages with parallax artwork, page dots and a button that changes on the last page.
// category: navigation
// tags: onboarding, welcome, intro, walkthrough, pager, parallax
// use: Up to four pages that explain an app the first time it opens.
// avoid: You want to point at things on a real screen. Use Coach Marks.
// keys: Arrow Right or Left = Next or previous page | Tab = Reaches Skip and Next | Enter or Space = Presses the focused button
// motion: Artwork moves faster than the text while swiping, which adds depth.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'page_dots.dart';
import 'spring_button.dart';

/// One page of an [OnboardingPager].
@immutable
class OnboardingPage {
  /// Creates a page.
  const OnboardingPage({
    required this.art,
    required this.title,
    required this.text,
  });

  /// A picture or widget above the text.
  final Widget art;

  /// A short headline.
  final String title;

  /// One or two sentences.
  final String text;
}

/// Swipeable welcome pages.
///
/// ```dart
/// OnboardingPager(
///   pages: const [
///     OnboardingPage(
///       art: Icon(Icons.map, size: 120),
///       title: 'Plan together',
///       text: 'Everyone sees changes right away.',
///     ),
///   ],
///   onDone: () => Navigator.pushReplacementNamed(context, '/home'),
/// )
/// ```
class OnboardingPager extends StatefulWidget {
  /// Creates the pager.
  const OnboardingPager({
    super.key,
    required this.pages,
    required this.onDone,
    this.nextLabel = 'Next',
    this.doneLabel = 'Get started',
    this.skipLabel = 'Skip',
  });

  /// The pages.
  final List<OnboardingPage> pages;

  /// Called by the last button and by skip.
  final VoidCallback onDone;

  /// Button text before the last page.
  final String nextLabel;

  /// Button text on the last page.
  final String doneLabel;

  /// Text of the button that leaves early.
  final String skipLabel;

  @override
  State<OnboardingPager> createState() => _OnboardingPagerState();
}

class _OnboardingPagerState extends State<OnboardingPager> {
  final PageController _pages = PageController();
  int _index = 0;

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  bool get _last => _index == widget.pages.length - 1;

  void _next() {
    if (_last) return widget.onDone();
    if (MediaQuery.disableAnimationsOf(context)) {
      _pages.jumpToPage(_index + 1);
    } else {
      _pages.nextPage(
        duration: const Duration(milliseconds: 460),
        curve: Curves.easeOutCubic,
      );
    }
  }

  /// Turns the page from the keyboard, without finishing on the last one.
  void _turn(int by) {
    final next = (_index + by).clamp(0, widget.pages.length - 1);
    if (next == _index) return;
    if (MediaQuery.disableAnimationsOf(context)) {
      _pages.jumpToPage(next);
    } else {
      _pages.animateToPage(
        next,
        duration: const Duration(milliseconds: 460),
        curve: Curves.easeOutCubic,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final rtl = Directionality.of(context) == TextDirection.rtl;
    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.arrowRight): () =>
            _turn(rtl ? -1 : 1),
        const SingleActivator(LogicalKeyboardKey.arrowLeft): () =>
            _turn(rtl ? 1 : -1),
      },
      child: Column(
        children: [
          Expanded(
            child: PageView.builder(
              controller: _pages,
              itemCount: widget.pages.length,
              onPageChanged: (index) => setState(() => _index = index),
              itemBuilder: _page,
            ),
          ),
          PageDots(controller: _pages, count: widget.pages.length),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
            child: Row(
              spacing: 8,
              children: [
                Expanded(
                  child: Visibility.maintain(
                    visible: !_last,
                    child: SpringButton(
                      label: widget.skipLabel,
                      style: SpringButtonStyle.ghost,
                      onPressed: _last ? null : widget.onDone,
                    ),
                  ),
                ),
                Expanded(
                  flex: 2,
                  child: SpringButton(
                    label: _last ? widget.doneLabel : widget.nextLabel,
                    expand: true,
                    onPressed: _next,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _page(BuildContext context, int i) {
    final theme = NiHiTheme.of(context);
    final page = widget.pages[i];
    final still = MediaQuery.disableAnimationsOf(context);
    return LayoutBuilder(
      builder: (context, constraints) => SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 28),
        child: ConstrainedBox(
          constraints: BoxConstraints(minHeight: constraints.maxHeight),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              AnimatedBuilder(
                animation: _pages,
                builder: (context, child) {
                  final offset =
                      _pages.hasClients && _pages.position.haveDimensions
                      ? i - _pages.page!
                      : 0.0;
                  return Transform.translate(
                    offset: Offset(
                      still ? 0 : offset * constraints.maxWidth * 0.35,
                      0,
                    ),
                    child: Transform.scale(
                      scale: still
                          ? 1
                          : (1 - offset.abs() * 0.25).clamp(0.5, 1.0),
                      child: child,
                    ),
                  );
                },
                child: page.art,
              ),
              const SizedBox(height: 24),
              Text(
                page.title,
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: theme.onSurface,
                  fontSize: 26,
                  height: 1.15,
                  letterSpacing: -0.6,
                  fontWeight: FontWeight.w500,
                ),
              ),
              const SizedBox(height: 10),
              Text(
                page.text,
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: theme.muted,
                  fontSize: 16,
                  height: 1.45,
                ),
              ),
              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }
}
