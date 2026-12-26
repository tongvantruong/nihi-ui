// ---nihi
// title: Reaction Picker
// description: Long-press a message and a bar of emoji springs out above it. Slide across to choose, let go to pick.
// category: feedback
// tags: reaction, emoji, long press, chat, message, picker, slide, badge
// use: Quick reactions on chat messages, comments or posts.
// avoid: The reaction changes something important. Use a clear button instead.
// keys: Arrow Left or Right = Moves between reactions | Enter or Space = Picks the focused one | Escape = Closes the bar
// a11y: The message has a "React" action, and tapToOpen opens the bar with a tap. Every emoji is a button with its name.
// motion: The bar springs up from the message, the emoji under the finger grows with its name, and the chosen badge pops in. Reduced motion shows and hides them at once.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import '../free/arrow_key_group.dart';

/// One choice in a [ReactionPicker].
@immutable
class Reaction {
  /// Creates a reaction.
  const Reaction(this.emoji, this.label);

  /// The emoji shown.
  final String emoji;

  /// Its name, shown while hovered and read by screen readers.
  final String label;

  @override
  bool operator ==(Object other) =>
      other is Reaction && other.emoji == emoji && other.label == label;

  @override
  int get hashCode => Object.hash(emoji, label);
}

/// Wraps a message so a long press opens a bar of reactions above it.
///
/// Keep the finger down and slide to choose, or let go and tap one. The
/// chosen reaction shows as a badge on the message's bottom corner, and
/// picking it again removes it.
///
/// ```dart
/// ReactionPicker(
///   selected: message.reaction,
///   onSelected: (reaction) => react(message, reaction),
///   child: ChatBubble(message),
/// )
/// ```
class ReactionPicker extends StatefulWidget {
  /// Creates a reaction picker around [child].
  const ReactionPicker({
    super.key,
    required this.child,
    required this.onSelected,
    this.selected,
    this.reactions = defaultReactions,
    this.tapToOpen = false,
    this.alignEnd = false,
    this.semanticLabel = 'React',
  });

  /// The message the reactions belong to.
  final Widget child;

  /// Called with the picked reaction, or null when the chosen one is picked
  /// again.
  final ValueChanged<Reaction?> onSelected;

  /// The reaction shown as a badge.
  final Reaction? selected;

  /// The choices, from left to right. Six fit a phone comfortably.
  final List<Reaction> reactions;

  /// Whether a tap opens the bar too, for people who can't long-press.
  final bool tapToOpen;

  /// Whether the bar and badge line up with the end edge, for your own
  /// messages on the right.
  final bool alignEnd;

  /// Name of the action that opens the bar, read by screen readers.
  final String semanticLabel;

  /// Love, laugh, wow, sad, angry and thumbs up.
  static const List<Reaction> defaultReactions = [
    Reaction('❤️', 'Love'),
    Reaction('😂', 'Haha'),
    Reaction('😮', 'Wow'),
    Reaction('😢', 'Sad'),
    Reaction('😡', 'Angry'),
    Reaction('👍', 'Like'),
  ];

  @override
  State<ReactionPicker> createState() => _ReactionPickerState();
}

const double _cell = 44;
const double _pad = 6;

class _ReactionPickerState extends State<ReactionPicker> {
  final OverlayPortalController _portal = OverlayPortalController();
  final LayerLink _link = LayerLink();
  final GlobalKey _bar = GlobalKey();
  bool _shown = false;
  int? _hover;
  int _closing = 0;

  void _open() {
    _closing++;
    _portal.show();
    setState(() {
      _shown = true;
      _hover = null;
    });
    if (NiHiTheme.of(context).haptics) HapticFeedback.mediumImpact();
  }

  void _close() {
    if (!_shown) return;
    setState(() {
      _shown = false;
      _hover = null;
    });
    final ticket = ++_closing;
    // Leaves the overlay once the exit has finished.
    Future.delayed(const Duration(milliseconds: 240), () {
      if (mounted && ticket == _closing) _portal.hide();
    });
  }

  void _pick(int index) {
    final reaction = widget.reactions[index];
    _close();
    widget.onSelected(reaction == widget.selected ? null : reaction);
  }

  int? _indexAt(Offset global) {
    final box = _bar.currentContext?.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return null;
    final local = box.globalToLocal(global);
    // Generous above and below, so the finger can sit under the bar.
    if (local.dy < -48 || local.dy > box.size.height + 72) return null;
    final i = ((local.dx - _pad) / _cell).floor();
    return i < 0 || i >= widget.reactions.length ? null : i;
  }

  void _slide(Offset global) {
    final i = _indexAt(global);
    if (i == _hover) return;
    setState(() => _hover = i);
    if (i != null && NiHiTheme.of(context).haptics) {
      HapticFeedback.selectionClick();
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final anchor = widget.alignEnd ? Alignment.topRight : Alignment.topLeft;
    final follower = widget.alignEnd
        ? Alignment.bottomRight
        : Alignment.bottomLeft;
    final selected = widget.selected;
    return CallbackShortcuts(
      bindings: {const SingleActivator(LogicalKeyboardKey.escape): _close},
      child: CompositedTransformTarget(
        link: _link,
        child: OverlayPortal(
          controller: _portal,
          overlayChildBuilder: (context) => Stack(
            children: [
              // Tapping anywhere else dismisses the bar.
              Positioned.fill(
                child: GestureDetector(
                  behavior: HitTestBehavior.translucent,
                  onTap: _close,
                  child: const SizedBox.expand(),
                ),
              ),
              CompositedTransformFollower(
                link: _link,
                targetAnchor: anchor,
                followerAnchor: follower,
                offset: const Offset(0, -8),
                showWhenUnlinked: false,
                child: IgnorePointer(
                  ignoring: !_shown,
                  child: SpringBuilder(
                    from: 0,
                    value: _shown ? 1 : 0,
                    spring: _shown ? theme.bouncy : theme.snappy,
                    builder: (context, t, child) => Opacity(
                      opacity: t.clamp(0.0, 1.0),
                      child: Transform.scale(
                        scale: 0.4 + 0.6 * t,
                        alignment: follower,
                        child: child,
                      ),
                    ),
                    child: _Bar(
                      key: _bar,
                      reactions: widget.reactions,
                      hover: _hover,
                      selected: selected,
                      onPick: _pick,
                    ),
                  ),
                ),
              ),
            ],
          ),
          child: Semantics(
            customSemanticsActions: {
              CustomSemanticsAction(label: widget.semanticLabel): _open,
            },
            value: selected == null ? null : 'Reacted ${selected.label}',
            child: GestureDetector(
              onTap: widget.tapToOpen ? _open : null,
              onLongPressStart: (_) => _open(),
              onLongPressMoveUpdate: (d) => _slide(d.globalPosition),
              onLongPressEnd: (d) {
                final i = _indexAt(d.globalPosition);
                // Released away from the bar: it stays open for a tap.
                if (i != null) _pick(i);
              },
              child: Stack(
                clipBehavior: Clip.none,
                children: [
                  Padding(
                    padding: EdgeInsets.only(bottom: selected == null ? 0 : 12),
                    child: widget.child,
                  ),
                  if (selected != null)
                    PositionedDirectional(
                      bottom: 0,
                      start: widget.alignEnd ? null : 12,
                      end: widget.alignEnd ? 12 : null,
                      child: SpringBuilder(
                        key: ValueKey(selected),
                        from: 0,
                        value: 1,
                        spring: theme.bouncy,
                        builder: (context, t, child) =>
                            Transform.scale(scale: t, child: child),
                        child: ExcludeSemantics(
                          child: Container(
                            height: 26,
                            padding: const EdgeInsets.symmetric(horizontal: 6),
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: theme.surface,
                              borderRadius: BorderRadius.circular(13),
                              border: Border.all(color: theme.line),
                              boxShadow: [
                                BoxShadow(
                                  color: theme.shadow,
                                  blurRadius: 6,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: Text(
                              selected.emoji,
                              style: const TextStyle(fontSize: 14, height: 1),
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Bar extends StatelessWidget {
  const _Bar({
    super.key,
    required this.reactions,
    required this.hover,
    required this.selected,
    required this.onPick,
  });

  final List<Reaction> reactions;
  final int? hover;
  final Reaction? selected;
  final ValueChanged<int> onPick;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Container(
      padding: const EdgeInsets.all(_pad),
      decoration: BoxDecoration(
        color: theme.surface,
        borderRadius: BorderRadius.circular(_cell / 2 + _pad),
        border: Border.all(color: theme.line),
        boxShadow: [
          BoxShadow(
            color: theme.shadow,
            blurRadius: 18,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: ArrowKeyGroup(
        axis: Axis.horizontal,
        autofocus: true,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (var i = 0; i < reactions.length; i++)
              SizedBox.square(
                dimension: _cell,
                child: Pressable(
                  onTap: () => onPick(i),
                  semanticLabel: reactions[i].label,
                  selected: reactions[i] == selected,
                  radius: _cell / 2,
                  scale: 0.85,
                  child: SpringBuilder(
                    value: hover == i ? 1 : 0,
                    spring: theme.bouncy,
                    builder: (context, t, child) => Stack(
                      clipBehavior: Clip.none,
                      alignment: Alignment.center,
                      children: [
                        Transform.translate(
                          offset: Offset(0, -10 * t),
                          child: Transform.scale(
                            scale: 1 + 0.45 * t,
                            child: child,
                          ),
                        ),
                        if (t > 0.05)
                          Positioned(
                            top: -34,
                            child: Opacity(
                              opacity: t.clamp(0.0, 1.0),
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 3,
                                ),
                                decoration: BoxDecoration(
                                  color: theme.onSurface,
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: Text(
                                  reactions[i].label,
                                  style: TextStyle(
                                    color: theme.surface,
                                    fontSize: 12,
                                    height: 1.25,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                    child: Text(
                      reactions[i].emoji,
                      style: const TextStyle(fontSize: 26, height: 1),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
