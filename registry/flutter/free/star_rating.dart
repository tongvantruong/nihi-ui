// ---nihi
// title: Star Rating
// description: Stars that fill one after another as a finger slides over them, with half stars for showing averages.
// category: selection
// tags: rating, stars, review, score, feedback, half star
// use: Asking for a score after an order or trip, or showing an average.
// avoid: You want to know how people feel rather than a score. Use Mood Picker.
// keys: Arrow Right or Up = One star more | Arrow Left or Down = One star less
// a11y: Works as one adjustable control, so a screen reader does not read five separate stars.
// motion: Each star pops as it fills, a little after the one before it.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// A row of stars to pick or show a rating.
///
/// ```dart
/// StarRating(
///   value: stars,
///   onChanged: (value) => setState(() => stars = value),
/// )
/// ```
class StarRating extends StatefulWidget {
  /// Creates a rating. Leave out [onChanged] to only show [value].
  const StarRating({
    super.key,
    required this.value,
    this.onChanged,
    this.count = 5,
    this.size = 40,
    this.color,
    this.semanticLabel = 'Rating',
  });

  /// Filled stars. Fractions are drawn when it is read-only.
  final double value;

  /// Called with a whole number of stars. Null makes it read-only.
  final ValueChanged<double>? onChanged;

  /// Number of stars.
  final int count;

  /// Size of each star. Keep it at 40 or more when people can change it.
  /// Stars shrink when there isn't room for [count] of them.
  final double size;

  /// Color of filled stars. Defaults to [NiHiTheme.accent].
  final Color? color;

  /// What is rated, read by screen readers.
  final String semanticLabel;

  @override
  State<StarRating> createState() => _StarRatingState();
}

class _StarRatingState extends State<StarRating> {
  bool _focused = false;

  /// The star size used in the last layout: [StarRating.size], or less to fit.
  double _star = 0;

  void _set(num value) {
    final next = value.clamp(1, widget.count).toDouble();
    if (next == widget.value) return;
    if (NiHiTheme.of(context).haptics) HapticFeedback.selectionClick();
    widget.onChanged!(next);
  }

  void _at(double dx) {
    final width = _star * widget.count;
    final rtl = Directionality.of(context) == TextDirection.rtl;
    _set(((rtl ? width - dx : dx) / _star).ceil());
  }

  String _text(double value) {
    final number = value == value.roundToDouble()
        ? '${value.round()}'
        : value.toStringAsFixed(1);
    return '$number of ${widget.count}';
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, box) {
      final room = box.maxWidth / widget.count;
      _star = room.isFinite ? room.clamp(0.0, widget.size) : widget.size;
      return _rating(context);
    },
  );

  Widget _rating(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final color = widget.color ?? theme.accent;
    final stars = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (var i = 0; i < widget.count; i++)
          SpringBuilder(
            value: (widget.value - i).clamp(0.0, 1.0),
            spring: theme.bouncy,
            builder: (context, t, _) => Transform.scale(
              // Largest halfway, so a star pops while it fills.
              scale: 1 + 0.6 * (t * (1 - t)).clamp(0.0, 0.25),
              child: Stack(
                children: [
                  Icon(
                    Icons.star_rounded,
                    size: _star,
                    color: theme.onSurface.withValues(alpha: 0.18),
                  ),
                  ClipRect(
                    clipper: _Part(
                      t.clamp(0.0, 1.0),
                      Directionality.of(context) == TextDirection.rtl,
                    ),
                    child: Icon(Icons.star_rounded, size: _star, color: color),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
    if (widget.onChanged == null) {
      return Semantics(
        label: widget.semanticLabel,
        value: _text(widget.value),
        child: stars,
      );
    }
    final more = (widget.value + 1).clamp(1, widget.count).toDouble();
    final less = (widget.value - 1).clamp(1, widget.count).toDouble();
    return Semantics(
      slider: true,
      label: widget.semanticLabel,
      value: _text(widget.value),
      increasedValue: _text(more),
      decreasedValue: _text(less),
      onIncrease: () => _set(more),
      onDecrease: () => _set(less),
      child: FocusableActionDetector(
        onShowFocusHighlight: (focused) => setState(() => _focused = focused),
        shortcuts: const {
          SingleActivator(LogicalKeyboardKey.arrowRight): _Step(1),
          SingleActivator(LogicalKeyboardKey.arrowUp): _Step(1),
          SingleActivator(LogicalKeyboardKey.arrowLeft): _Step(-1),
          SingleActivator(LogicalKeyboardKey.arrowDown): _Step(-1),
        },
        actions: {
          _Step: CallbackAction<_Step>(
            onInvoke: (step) {
              _set(widget.value + step.by);
              return null;
            },
          ),
        },
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: true,
          onTapDown: (d) => _at(d.localPosition.dx),
          onHorizontalDragUpdate: (d) => _at(d.localPosition.dx),
          child: Container(
            constraints: const BoxConstraints(minHeight: 48),
            foregroundDecoration: BoxDecoration(
              borderRadius: BorderRadius.circular(theme.radiusSmall),
              border: _focused
                  ? Border.all(color: theme.onSurface, width: 2)
                  : null,
            ),
            child: Center(widthFactor: 1, heightFactor: 1, child: stars),
          ),
        ),
      ),
    );
  }
}

class _Step extends Intent {
  const _Step(this.by);
  final int by;
}

class _Part extends CustomClipper<Rect> {
  const _Part(this.t, this.rtl);
  final double t;
  final bool rtl;
  @override
  Rect getClip(Size size) => Rect.fromLTWH(
    rtl ? size.width * (1 - t) : 0,
    0,
    size.width * t,
    size.height,
  );
  @override
  bool shouldReclip(_Part old) => old.t != t || old.rtl != rtl;
}
