// ---nihi
// title: Morph Select
// description: A select field that grows into its own list of options, keeping the chosen one under your finger.
// category: inputs
// tags: select, dropdown, picker, menu, combobox, form, spring
// use: Choosing one of about three to ten options in a form.
// avoid: There are two options, use Spring Tabs, or very many, use Autocomplete Field.
// keys: Enter or Space = Opens the list | Arrow Up or Down = Move between options | Home or End = First or last option | Letters = Jump to an option by its name | Escape = Closes
// a11y: Announced as a button with its current value.
// motion: The field itself grows into the list and keeps the chosen option in place.
// ---

import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';

/// One choice in a [MorphSelect].
@immutable
class MorphSelectOption<T> {
  /// Creates a choice.
  const MorphSelectOption(this.value, this.label);

  /// Passed to [MorphSelect.onChanged].
  final T value;

  /// Shown in the field and in the list.
  final String label;
}

/// A select field that transforms into its list of options.
///
/// It is controlled: update [value] when [onChanged] is called. In the open
/// list, arrow keys, Home, End, Enter, Escape and typing a label all work.
///
/// ```dart
/// MorphSelect<String>(
///   value: city,
///   semanticLabel: 'City',
///   options: const [
///     MorphSelectOption('par', 'Paris'),
///     MorphSelectOption('tyo', 'Tokyo'),
///   ],
///   onChanged: (value) => setState(() => city = value),
/// )
/// ```
class MorphSelect<T> extends StatefulWidget {
  /// Creates a select. Pass a null [onChanged] to disable it.
  const MorphSelect({
    super.key,
    required this.value,
    required this.options,
    required this.onChanged,
    required this.semanticLabel,
    this.placeholder = 'Select',
  }) : assert(options.length > 0);

  /// The selected value, or null when nothing is selected yet.
  final T? value;

  /// The choices, in order.
  final List<MorphSelectOption<T>> options;

  /// Called with the chosen value. Null disables the select.
  final ValueChanged<T>? onChanged;

  /// What is being chosen, read by screen readers.
  final String semanticLabel;

  /// Shown while [value] matches no option.
  final String placeholder;

  @override
  State<MorphSelect<T>> createState() => _MorphSelectState<T>();
}

/// Height shared by the field and each row, so they line up exactly.
double _rowHeight(BuildContext context) =>
    math.max(48.0, MediaQuery.textScalerOf(context).scale(16) * 1.4 + 20);

class _MorphSelectState<T> extends State<MorphSelect<T>> {
  bool _open = false;

  int get _selected =>
      widget.options.indexWhere((option) => option.value == widget.value);

  Future<void> _show() async {
    if (_open) return;
    final navigator = Navigator.of(context);
    final box = context.findRenderObject()! as RenderBox;
    final overlay = navigator.overlay!.context.findRenderObject();
    final route = _SelectRoute(
      field: box.localToGlobal(Offset.zero, ancestor: overlay) & box.size,
      labels: [for (final option in widget.options) option.label],
      selected: _selected,
      semanticLabel: widget.semanticLabel,
      theme: NiHiTheme.of(context),
      animate: !MediaQuery.disableAnimationsOf(context),
      closeLabel: MaterialLocalizations.of(context).modalBarrierDismissLabel,
      capturedThemes: InheritedTheme.capture(
        from: context,
        to: navigator.context,
      ),
    );
    setState(() => _open = true);
    final index = await navigator.push(route);
    // Applied before the list collapses, so it lands on the new label.
    if (index != null && index != _selected && mounted) {
      widget.onChanged?.call(widget.options[index].value);
    }
    await route.completed;
    if (mounted) setState(() => _open = false);
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final enabled = widget.onChanged != null;
    final selected = _selected;
    final label = selected < 0
        ? widget.placeholder
        : widget.options[selected].label;
    return Semantics(
      container: true,
      button: true,
      enabled: enabled,
      expanded: _open,
      label: widget.semanticLabel,
      value: label,
      onTap: enabled ? _show : null,
      excludeSemantics: true,
      child: Visibility(
        visible: !_open,
        maintainSize: true,
        maintainAnimation: true,
        maintainState: true,
        child: Opacity(
          opacity: enabled ? 1 : 0.4,
          child: Material(
            color: theme.surface,
            shape: RoundedRectangleBorder(
              side: BorderSide(color: theme.track),
              borderRadius: BorderRadius.circular(theme.radiusMedium),
            ),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              onTap: enabled ? _show : null,
              child: _Row(
                label: label,
                color: selected < 0 ? theme.muted : theme.onSurface,
                icon: Icon(Icons.unfold_more, size: 20, color: theme.muted),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Row extends StatelessWidget {
  const _Row({required this.label, required this.color, this.icon});

  final String label;
  final Color color;
  final Widget? icon;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: _rowHeight(context),
    child: Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(color: color, fontSize: 16, height: 1.4),
            ),
          ),
          ?icon,
        ],
      ),
    ),
  );
}

class _SelectRoute extends PopupRoute<int> {
  _SelectRoute({
    required this.field,
    required this.labels,
    required this.selected,
    required this.semanticLabel,
    required this.theme,
    required this.animate,
    required this.closeLabel,
    required this.capturedThemes,
  });

  final Rect field;
  final List<String> labels;
  final int selected;
  final String semanticLabel;
  final NiHiTheme theme;
  final bool animate;
  final String closeLabel;
  final CapturedThemes capturedThemes;

  @override
  bool get barrierDismissible => true;

  @override
  String get barrierLabel => closeLabel;

  @override
  Color? get barrierColor => null;

  @override
  Duration get transitionDuration =>
      animate ? const Duration(milliseconds: 300) : Duration.zero;

  @override
  AnimationController createAnimationController() =>
      AnimationController.unbounded(vsync: navigator!, debugLabel: 'Select');

  @override
  Simulation createSimulation({required bool forward}) {
    final target = forward ? 1.0 : 0.0;
    return SpringSimulation(
      forward ? theme.smooth : theme.snappy,
      animate ? controller!.value : target,
      target,
      animate ? controller!.velocity : 0,
      tolerance: const Tolerance(velocity: 0.01),
    );
  }

  @override
  Widget buildPage(
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
  ) => capturedThemes.wrap(_SelectList(route: this, animation: animation));
}

class _SelectList extends StatefulWidget {
  const _SelectList({required this.route, required this.animation});

  final _SelectRoute route;
  final Animation<double> animation;

  @override
  State<_SelectList> createState() => _SelectListState();
}

class _SelectListState extends State<_SelectList>
    with SingleTickerProviderStateMixin {
  static const double _padding = 6;

  late int _active = math.max(0, _route.selected);

  /// Where the highlight is, measured in rows.
  late final AnimationController _highlight = AnimationController.unbounded(
    vsync: this,
    value: _active.toDouble(),
  );
  ScrollController? _scroll;
  double _row = 48;
  Rect _list = Rect.zero;

  /// The row that lines up with the field while opening and closing.
  late int _anchor = _active;
  String _typed = '';
  DateTime _typedAt = DateTime(0);

  _SelectRoute get _route => widget.route;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _row = _rowHeight(context);
    final area =
        (MediaQuery.viewPaddingOf(context) +
                MediaQuery.viewInsetsOf(context) +
                const EdgeInsets.all(8))
            .deflateRect(Offset.zero & MediaQuery.sizeOf(context));
    final content = _route.labels.length * _row + _padding * 2;
    final height = math.min<double>(content, math.max(_row, area.height));
    // Starts with the chosen row on top of the field, then moves on screen.
    final wanted = _route.field.top - _padding - _active * _row;
    final top = wanted.clamp(
      area.top,
      math.max<double>(area.top, area.bottom - height),
    );
    _list = Rect.fromLTWH(_route.field.left, top, _route.field.width, height);
    _scroll ??= ScrollController(
      initialScrollOffset: (top - wanted).clamp(0.0, content - height),
    );
  }

  @override
  void dispose() {
    _scroll?.dispose();
    _highlight.dispose();
    super.dispose();
  }

  double get _offset =>
      _scroll!.hasClients ? _scroll!.offset : _scroll!.initialScrollOffset;

  void _setActive(int index, {bool reveal = true}) {
    if (index == _active) return;
    setState(() => _active = index);
    _highlight.springTo(
      index.toDouble(),
      _route.theme.snappy,
      animate: _route.animate,
    );
    if (!reveal) return;
    final top = _padding + index * _row;
    final visible = _list.height - _padding;
    if (top < _offset) {
      _scroll!.jumpTo(math.max(0, top - _padding));
    } else if (top + _row > _offset + visible) {
      _scroll!.jumpTo(top + _row - visible);
    }
  }

  void _choose(int index) {
    if (!_route.isCurrent) return;
    if (_route.theme.haptics) HapticFeedback.selectionClick();
    _anchor = index;
    Navigator.pop(context, index);
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is KeyUpEvent) return KeyEventResult.ignored;
    final last = _route.labels.length - 1;
    switch (event.logicalKey) {
      case LogicalKeyboardKey.arrowDown:
        _setActive(math.min(last, _active + 1));
      case LogicalKeyboardKey.arrowUp:
        _setActive(math.max(0, _active - 1));
      case LogicalKeyboardKey.home:
        _setActive(0);
      case LogicalKeyboardKey.end:
        _setActive(last);
      case LogicalKeyboardKey.enter || LogicalKeyboardKey.numpadEnter:
        _choose(_active);
      case LogicalKeyboardKey.space when _typed.isEmpty || _typingEnded:
        _choose(_active);
      default:
        final character = event.character;
        if (character == null || character.trim().isEmpty && _typed.isEmpty) {
          return KeyEventResult.ignored;
        }
        _type(character.toLowerCase());
    }
    return KeyEventResult.handled;
  }

  bool get _typingEnded =>
      DateTime.now().difference(_typedAt) > const Duration(milliseconds: 800);

  void _type(String character) {
    _typed = _typingEnded ? character : _typed + character;
    _typedAt = DateTime.now();
    final match = _route.labels.indexWhere(
      (label) => label.toLowerCase().startsWith(_typed),
    );
    if (match >= 0) _setActive(match);
  }

  Widget _buildRow(int i) {
    final theme = _route.theme;
    final selected = i == _route.selected;
    return Semantics(
      button: true,
      selected: selected,
      inMutuallyExclusiveGroup: true,
      child: MouseRegion(
        cursor: SystemMouseCursors.click,
        onHover: (_) => _setActive(i, reveal: false),
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapDown: (_) => _setActive(i, reveal: false),
          onTap: () => _choose(i),
          child: _Row(
            label: _route.labels[i],
            color: theme.onSurface,
            icon: selected
                ? Icon(Icons.check, size: 20, color: theme.accent)
                : null,
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = _route.theme;
    final rows = Semantics(
      scopesRoute: true,
      namesRoute: true,
      explicitChildNodes: true,
      label: _route.semanticLabel,
      child: Focus(
        autofocus: true,
        onKeyEvent: _onKey,
        child: Material(
          type: MaterialType.transparency,
          child: SingleChildScrollView(
            controller: _scroll,
            padding: const EdgeInsets.symmetric(vertical: _padding),
            child: CustomPaint(
              painter: _HighlightPainter(
                position: _highlight,
                rowHeight: _row,
                color: theme.track.withValues(alpha: 0.18),
                radius: math.max(0, theme.radiusMedium - _padding),
              ),
              // Only rows near the visible part are built, so a long list
              // such as every country opens without a pause.
              child: SizedBox(
                height: _route.labels.length * _row,
                child: ListenableBuilder(
                  listenable: _scroll!,
                  builder: (context, _) {
                    // Before the first frame the list opens at the chosen row.
                    final scroll = _scroll!;
                    final offset = scroll.hasClients
                        ? scroll.offset
                        : scroll.initialScrollOffset;
                    final view = _list.height;
                    final first = math.max(0, ((offset - view) / _row).floor());
                    final last = math.min(
                      _route.labels.length - 1,
                      ((offset + view * 2) / _row).ceil(),
                    );
                    return Stack(
                      children: [
                        for (var i = first; i <= last; i++)
                          Positioned(
                            key: ValueKey(i),
                            top: i * _row,
                            left: 0,
                            right: 0,
                            height: _row,
                            child: _buildRow(i),
                          ),
                      ],
                    );
                  },
                ),
              ),
            ),
          ),
        ),
      ),
    );

    return AnimatedBuilder(
      animation: widget.animation,
      child: rows,
      builder: (context, child) {
        final t = widget.animation.value;
        final settled = t.clamp(0.0, 1.0);
        final lerped = Rect.lerp(_route.field, _list, t)!;
        final rect = Rect.fromLTWH(
          lerped.left,
          lerped.top,
          lerped.width,
          math.max(_row / 2, lerped.height),
        );
        // Slides the rows so the anchor starts exactly on the field's label.
        final anchorTop = _list.top + _padding + _anchor * _row - _offset;
        final shift = (_route.field.top - anchorTop) * (1 - t);
        return Stack(
          children: [
            Positioned.fromRect(
              rect: rect,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: theme.surface,
                  borderRadius: BorderRadius.circular(theme.radiusMedium),
                  border: Border.all(
                    color: Color.lerp(
                      theme.track,
                      theme.track.withValues(alpha: 0.3),
                      settled,
                    )!,
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: theme.shadow.withValues(
                        alpha: theme.shadow.a * settled,
                      ),
                      blurRadius: 32,
                      offset: const Offset(0, 12),
                    ),
                  ],
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(theme.radiusMedium),
                  child: OverflowBox(
                    alignment: Alignment.topCenter,
                    minHeight: _list.height,
                    maxHeight: _list.height,
                    child: Transform.translate(
                      offset: Offset(0, _list.top + shift - rect.top),
                      child: child,
                    ),
                  ),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

class _HighlightPainter extends CustomPainter {
  _HighlightPainter({
    required this.position,
    required this.rowHeight,
    required this.color,
    required this.radius,
  }) : super(repaint: position);

  final Animation<double> position;
  final double rowHeight;
  final Color color;
  final double radius;

  @override
  void paint(Canvas canvas, Size size) => canvas.drawRRect(
    RRect.fromRectAndRadius(
      Rect.fromLTWH(6, position.value * rowHeight, size.width - 12, rowHeight),
      Radius.circular(radius),
    ),
    Paint()..color = color,
  );

  @override
  bool shouldRepaint(_HighlightPainter old) =>
      old.rowHeight != rowHeight || old.color != color || old.radius != radius;
}
