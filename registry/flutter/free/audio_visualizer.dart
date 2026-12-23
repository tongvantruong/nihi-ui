// ---nihi
// title: Audio Visualizer
// description: Equalizer bars, in a row or a ring, that jump with the audio level and fall back slowly.
// category: media
// tags: audio, equalizer, visualizer, bars, music, podcast, playing, level, spectrum
// use: Showing that audio is playing, next to a track, a podcast or a voice note.
// avoid: There is no audio level to show. A still icon is clearer than bars that pretend.
// a11y: Decoration. Pair it with a visible play or pause button that says what is playing. It rests flat with reduced motion.
// motion: Each bar rises fast and falls slowly, like a VU meter, with its own rhythm when only one level is given.
// ---

import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';

import '../theme/nihi_theme.dart';

/// How [AudioVisualizer] lays out its bars.
enum AudioVisualizerStyle {
  /// A row of vertical bars, growing from the middle.
  bars,

  /// Bars around a circle, growing outward.
  circular,
}

/// Bars that bounce with [level] or [bands].
///
/// ```dart
/// AudioVisualizer(
///   level: player.level, // 0 to 1
///   active: player.playing,
/// )
/// ```
class AudioVisualizer extends StatefulWidget {
  /// Creates an audio visualizer.
  const AudioVisualizer({
    super.key,
    this.level = 0,
    this.bands,
    this.active = true,
    this.style = AudioVisualizerStyle.bars,
    this.barCount,
    this.size,
    this.color,
  });

  /// How loud the audio is now, from 0 to 1. Update it many times a second.
  final double level;

  /// Levels from 0 to 1 per frequency band, low first. When given, they are
  /// spread over the bars and [level] is ignored.
  final List<double>? bands;

  /// Whether audio is playing. Off, the bars fall flat.
  final bool active;

  /// A row of bars or a ring.
  final AudioVisualizerStyle style;

  /// Number of bars. Defaults to 5 in a row and 28 in a ring.
  final int? barCount;

  /// Height of the row, or diameter of the ring. Defaults to 28 and 120.
  final double? size;

  /// Bar color. Defaults to the theme accent.
  final Color? color;

  @override
  State<AudioVisualizer> createState() => _AudioVisualizerState();
}

class _AudioVisualizerState extends State<AudioVisualizer>
    with SingleTickerProviderStateMixin {
  late final Ticker _ticker;
  final ValueNotifier<List<double>> _levels = ValueNotifier(const []);
  Duration _last = Duration.zero;
  double _time = 0;

  int get _count =>
      widget.barCount ?? (widget.style == AudioVisualizerStyle.bars ? 5 : 28);

  bool get _run => widget.active && !MediaQuery.disableAnimationsOf(context);

  @override
  void initState() {
    super.initState();
    _ticker = createTicker(_tick);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _sync();
  }

  @override
  void didUpdateWidget(AudioVisualizer oldWidget) {
    super.didUpdateWidget(oldWidget);
    _sync();
  }

  void _sync() {
    if (_levels.value.length != _count) {
      _levels.value = List.filled(_count, 0);
    }
    if (MediaQuery.disableAnimationsOf(context)) {
      _ticker.stop();
      _levels.value = List.filled(_count, 0);
    } else if (_run && !_ticker.isActive) {
      _last = Duration.zero;
      _ticker.start();
    }
    // When it stops, the ticker keeps running until the bars are flat.
  }

  /// What bar [i] aims for now.
  double _target(int i, int n) {
    if (!_run) return 0;
    final bands = widget.bands;
    if (bands != null && bands.isNotEmpty) {
      final x = n == 1 ? 0.0 : i / (n - 1) * (bands.length - 1);
      final a = bands[x.floor()];
      final b = bands[math.min(x.ceil(), bands.length - 1)];
      return (a + (b - a) * (x - x.floor())).clamp(0.0, 1.0);
    }
    // One level: every bar gets its own rhythm around it.
    final level = widget.level.clamp(0.0, 1.0);
    final speed = 5.0 + (i * 7919 % 13) * 0.6;
    final phase = i * 2.39996;
    final rhythm =
        0.55 +
        0.3 * math.sin(_time * speed + phase) +
        0.15 * math.sin(_time * speed * 2.3 + phase * 1.7);
    return (level * rhythm).clamp(0.0, 1.0);
  }

  void _tick(Duration elapsed) {
    final dt = (elapsed - _last).inMicroseconds / 1e6;
    _last = elapsed;
    _time += dt;
    final n = _count;
    var moving = false;
    final next = [
      for (var i = 0; i < n; i++)
        () {
          final v = i < _levels.value.length ? _levels.value[i] : 0.0;
          final target = _target(i, n);
          // Fast attack, slow decay.
          final rate = target > v ? 18.0 : 5.0;
          final out = v + (target - v) * math.min(1, rate * dt);
          if (out > 0.002) moving = true;
          return out;
        }(),
    ];
    _levels.value = next;
    if (!_run && !moving) _ticker.stop();
  }

  @override
  void dispose() {
    _ticker.dispose();
    _levels.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? NiHiTheme.of(context).accent;
    final bars = widget.style == AudioVisualizerStyle.bars;
    final size = widget.size ?? (bars ? 28 : 120);
    final width = bars
        ? _count * (size * 0.16) + (_count - 1) * size * 0.12
        : size;
    return ExcludeSemantics(
      child: SizedBox(
        width: width,
        height: size,
        child: RepaintBoundary(
          child: CustomPaint(
            painter: bars
                ? _BarsPainter(_levels, color)
                : _RingPainter(_levels, color),
          ),
        ),
      ),
    );
  }
}

/// The resting height of a bar, as a part of its full height.
const _rest = 0.14;

class _BarsPainter extends CustomPainter {
  _BarsPainter(this.levels, this.color) : super(repaint: levels);

  final ValueListenable<List<double>> levels;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final values = levels.value;
    final n = values.length;
    if (n == 0) return;
    final bar = size.height * 0.16;
    final gap = n == 1 ? 0.0 : (size.width - n * bar) / (n - 1);
    final paint = Paint()..color = color;
    for (var i = 0; i < n; i++) {
      final h = size.height * (_rest + (1 - _rest) * values[i]);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromCenter(
            center: Offset(i * (bar + gap) + bar / 2, size.height / 2),
            width: bar,
            height: math.max(bar, h),
          ),
          Radius.circular(bar / 2),
        ),
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(_BarsPainter old) => old.color != color;
}

class _RingPainter extends CustomPainter {
  _RingPainter(this.levels, this.color) : super(repaint: levels);

  final ValueListenable<List<double>> levels;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final values = levels.value;
    final n = values.length;
    if (n == 0) return;
    final s = size.shortestSide;
    final c = size.center(Offset.zero);
    final inner = s * 0.3;
    final reach = s * 0.18;
    final stroke = math.min(s * 0.035, math.pi * 2 * inner / n * 0.55);
    final average = values.reduce((a, b) => a + b) / n;
    canvas.drawCircle(
      c,
      inner * (0.82 + 0.12 * average),
      Paint()..color = color.withValues(alpha: 0.14 + 0.16 * average),
    );
    final paint = Paint()
      ..color = color
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round;
    for (var i = 0; i < n; i++) {
      final angle = -math.pi / 2 + i * math.pi * 2 / n;
      final length = reach * (_rest + (1 - _rest) * values[i]);
      canvas.drawLine(
        c + Offset.fromDirection(angle, inner),
        c + Offset.fromDirection(angle, inner + length),
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.color != color;
}
