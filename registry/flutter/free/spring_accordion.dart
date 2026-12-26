// ---nihi
// title: Spring Accordion
// description: Sections that spring open and closed, pushing the ones below them along.
// category: lists
// tags: accordion, expansion, collapse, faq, details, disclosure, spring
// use: Questions and answers, or details that most people skip.
// avoid: Everyone needs the content. Show it.
// keys: Arrow Up or Down = Moves between headers | Home or End = First or last header | Enter or Space = Opens or closes the focused one
// a11y: Headers announce whether they are expanded.
// motion: Sections push the ones below along with one shared spring.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import '../free/arrow_key_group.dart';

/// One section of a [SpringAccordion].
@immutable
class SpringAccordionItem {
  /// Creates a section.
  const SpringAccordionItem({required this.title, required this.child});

  /// Always visible. Tapping it opens the section.
  final String title;

  /// Shown while the section is open.
  final Widget child;
}

/// A list of sections that open and close.
///
/// ```dart
/// SpringAccordion(
///   items: const [
///     SpringAccordionItem(
///       title: 'Can I cancel at any time?',
///       child: Text('Yes. You keep access until the period ends.'),
///     ),
///   ],
/// )
/// ```
class SpringAccordion extends StatefulWidget {
  /// Creates an accordion.
  const SpringAccordion({
    super.key,
    required this.items,
    this.initiallyOpen,
    this.allowMultiple = false,
  });

  /// The sections, in order.
  final List<SpringAccordionItem> items;

  /// The section that starts open, if any.
  final int? initiallyOpen;

  /// Whether several sections can be open at once.
  final bool allowMultiple;

  @override
  State<SpringAccordion> createState() => _SpringAccordionState();
}

class _SpringAccordionState extends State<SpringAccordion> {
  late final Set<int> _open = {?widget.initiallyOpen};

  void _toggle(int index) => setState(() {
    if (_open.remove(index)) return;
    if (!widget.allowMultiple) _open.clear();
    _open.add(index);
  });

  @override
  Widget build(BuildContext context) {
    final line = NiHiTheme.of(context).track.withValues(alpha: 0.3);
    return ArrowKeyGroup(
      axis: Axis.vertical,
      loop: false,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final (i, item) in widget.items.indexed) ...[
            if (i > 0) Container(height: 1, color: line),
            _Section(
              item: item,
              open: _open.contains(i),
              onToggle: () => _toggle(i),
            ),
          ],
        ],
      ),
    );
  }
}

class _Section extends StatefulWidget {
  const _Section({
    required this.item,
    required this.open,
    required this.onToggle,
  });

  final SpringAccordionItem item;
  final bool open;
  final VoidCallback onToggle;

  @override
  State<_Section> createState() => _SectionState();
}

class _SectionState extends State<_Section>
    with SingleTickerProviderStateMixin {
  /// 0 when closed, 1 when open.
  late final AnimationController _reveal = AnimationController.unbounded(
    vsync: this,
    value: widget.open ? 1 : 0,
  );

  @override
  void didUpdateWidget(_Section oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.open == widget.open) return;
    final theme = NiHiTheme.of(context);
    _reveal.springTo(
      widget.open ? 1 : 0,
      widget.open ? theme.smooth : theme.snappy,
      animate: !MediaQuery.disableAnimationsOf(context),
    );
  }

  @override
  void dispose() {
    _reveal.dispose();
    super.dispose();
  }

  Widget _buildHeader(NiHiTheme theme) => Semantics(
    button: true,
    expanded: widget.open,
    child: InkWell(
      onTap: widget.onToggle,
      borderRadius: BorderRadius.circular(theme.radiusSmall),
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 56),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 12),
          child: Row(
            spacing: 16,
            children: [
              Expanded(
                child: Text(
                  widget.item.title,
                  style: TextStyle(
                    color: theme.onSurface,
                    fontSize: 16,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
              CustomPaint(
                size: const Size.square(14),
                painter: _PlusPainter(_reveal, theme.muted),
              ),
            ],
          ),
        ),
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Material(
      type: MaterialType.transparency,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _buildHeader(theme),
          AnimatedBuilder(
            animation: _reveal,
            child: ExcludeFocus(
              excluding: !widget.open,
              child: ExcludeSemantics(
                excluding: !widget.open,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(8, 0, 8, 20),
                  child: DefaultTextStyle.merge(
                    style: TextStyle(color: theme.muted, height: 1.5),
                    child: widget.item.child,
                  ),
                ),
              ),
            ),
            builder: (context, child) => ClipRect(
              child: Align(
                alignment: AlignmentDirectional.topStart,
                heightFactor: math.max(0, _reveal.value),
                child: Opacity(
                  opacity: _reveal.value.clamp(0.0, 1.0),
                  child: child,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// A plus that turns into a minus.
class _PlusPainter extends CustomPainter {
  _PlusPainter(this.open, this.color) : super(repaint: open);

  final Animation<double> open;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 2
      ..strokeCap = StrokeCap.round;
    final radius = size.width / 2;
    canvas.translate(radius, radius);
    canvas.rotate(open.value * math.pi / 2);
    canvas.drawLine(Offset(0, -radius), Offset(0, radius), paint);
    canvas.rotate(open.value * math.pi / 2);
    canvas.drawLine(Offset(-radius, 0), Offset(radius, 0), paint);
  }

  @override
  bool shouldRepaint(_PlusPainter old) =>
      old.color != color || old.open != open;
}
