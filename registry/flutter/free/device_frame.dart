// ---nihi
// title: Device Frame
// description: A phone with a metal rim, glass glare and a dynamic island, wrapped around any screen for showcases and onboarding.
// category: display
// tags: mockup, phone, device, frame, bezel, showcase, onboarding, marketing, preview, iphone
// use: App previews in onboarding, a landing screen or a "what's new" sheet.
// avoid: The screen is the app itself. A frame inside a phone looks odd.
// a11y: The frame is decoration. Only the screen inside is read.
// motion: None. It is still, and the screen inside moves as it likes.
// ---

import 'package:flutter/material.dart';

/// Shows [screen] inside a drawn phone.
///
/// ```dart
/// DeviceFrame(
///   width: 240,
///   screen: const HomeScreen(),
/// )
/// ```
class DeviceFrame extends StatelessWidget {
  /// Creates a phone frame.
  const DeviceFrame({
    super.key,
    required this.screen,
    this.width = 260,
    this.color = const Color(0xFF2B2D33),
    this.glare = true,
  });

  /// What is on the phone's screen. It gets a 390 by 844 point canvas,
  /// scaled to fit.
  final Widget screen;

  /// Width of the phone. It is about twice as tall.
  final double width;

  /// Color of the metal rim.
  final Color color;

  /// Whether light glances off the glass.
  final bool glare;

  static const Size _screen = Size(390, 844);

  @override
  Widget build(BuildContext context) {
    final rim = width * 0.035;
    final screenWidth = width - rim * 2;
    final height = screenWidth * _screen.height / _screen.width + rim * 2;
    final radius = width * 0.16;
    return SizedBox(
      width: width,
      height: height,
      child: Stack(
        children: [
          // Metal rim, lighter at the edges.
          Positioned.fill(
            child: ExcludeSemantics(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(radius),
                  gradient: LinearGradient(
                    colors: [
                      Color.lerp(color, const Color(0xFFFFFFFF), 0.35)!,
                      color,
                      Color.lerp(color, const Color(0xFF000000), 0.3)!,
                      color,
                      Color.lerp(color, const Color(0xFFFFFFFF), 0.25)!,
                    ],
                    stops: const [0, 0.08, 0.5, 0.92, 1],
                  ),
                  boxShadow: const [
                    BoxShadow(
                      color: Color(0x40000000),
                      blurRadius: 30,
                      offset: Offset(0, 18),
                    ),
                  ],
                ),
              ),
            ),
          ),
          // Side buttons.
          for (final (top, length, left) in [
            (0.2, 0.06, true),
            (0.28, 0.1, true),
            (0.4, 0.1, true),
            (0.3, 0.14, false),
          ])
            Positioned(
              top: height * top,
              height: height * length,
              left: left ? -1.5 : null,
              right: left ? null : -1.5,
              width: 3,
              child: ExcludeSemantics(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    color: Color.lerp(color, const Color(0xFF000000), 0.2),
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
            ),
          // The screen.
          Positioned.fill(
            left: rim,
            top: rim,
            right: rim,
            bottom: rim,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(radius - rim),
              child: ColoredBox(
                color: const Color(0xFF000000),
                child: FittedBox(
                  child: SizedBox.fromSize(
                    size: _screen,
                    child: MediaQuery(
                      data: MediaQuery.of(context).copyWith(
                        size: _screen,
                        padding: const EdgeInsets.only(top: 54, bottom: 34),
                        viewPadding: const EdgeInsets.only(top: 54, bottom: 34),
                      ),
                      child: screen,
                    ),
                  ),
                ),
              ),
            ),
          ),
          // Dynamic island.
          Positioned(
            top: rim + screenWidth * 0.03,
            left: 0,
            right: 0,
            child: Center(
              child: ExcludeSemantics(
                child: Container(
                  width: screenWidth * 0.32,
                  height: screenWidth * 0.09,
                  decoration: BoxDecoration(
                    color: const Color(0xFF000000),
                    borderRadius: BorderRadius.circular(screenWidth),
                  ),
                ),
              ),
            ),
          ),
          if (glare)
            Positioned.fill(
              left: rim,
              top: rim,
              right: rim,
              bottom: rim,
              child: IgnorePointer(
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(radius - rim),
                  child: const DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment(-1, -1),
                        end: Alignment(0.2, 0.3),
                        colors: [Color(0x26FFFFFF), Color(0x00FFFFFF)],
                        stops: [0, 1],
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
