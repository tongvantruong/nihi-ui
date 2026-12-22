// ---nihi
// title: Chat Thread
// description: Message bubbles that join into groups, spring in from the sender's side and show when someone is typing.
// category: lists
// tags: chat, messages, bubbles, conversation, typing indicator, messenger, support
// use: Conversations between people or with an assistant.
// avoid: The texts are long comments with titles. Use cards.
// a11y: Each bubble is read with its sender. New messages are announced.
// motion: New bubbles spring up from the bottom corner. Typing dots wave.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'loading_dots.dart';
import 'spring_builder.dart';

/// One message of a [ChatThread].
@immutable
class ChatMessage {
  /// Creates a message.
  const ChatMessage({
    required this.id,
    required this.text,
    this.sender,
    this.status,
  });

  /// Stays the same for the life of the message.
  final Object id;

  /// What was said.
  final String text;

  /// Name of the other person. Null means it was sent from this device.
  final String? sender;

  /// Small text under the bubble, such as "Read 14:02".
  final String? status;
}

/// A conversation that starts at the bottom.
///
/// ```dart
/// ChatThread(
///   messages: messages,
///   typing: 'Mara',
/// )
/// ```
class ChatThread extends StatelessWidget {
  /// Creates a thread.
  const ChatThread({
    super.key,
    required this.messages,
    this.typing,
    this.controller,
    this.shrinkWrap = false,
  });

  /// The messages, oldest first.
  final List<ChatMessage> messages;

  /// Name of the person who is typing. Null hides the dots.
  final String? typing;

  /// Optional scroll controller. Offset zero is the newest message.
  final ScrollController? controller;

  /// Whether to be only as tall as the messages.
  final bool shrinkWrap;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final extra = typing == null ? 0 : 1;
    return ListView.builder(
      reverse: true,
      shrinkWrap: shrinkWrap,
      controller: controller,
      padding: const EdgeInsets.all(14),
      itemCount: messages.length + extra,
      findChildIndexCallback: (key) {
        final i = messages.indexWhere((m) => ValueKey(m.id) == key);
        return i < 0 ? null : messages.length - 1 - i + extra;
      },
      itemBuilder: (context, reversed) {
        if (reversed < extra) {
          return Semantics(
            key: const ValueKey('typing'),
            liveRegion: true,
            label: '$typing is typing',
            child: Align(
              alignment: AlignmentDirectional.centerStart,
              child: Container(
                margin: const EdgeInsets.only(top: 10),
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 15,
                ),
                decoration: BoxDecoration(
                  color: theme.fill,
                  borderRadius: BorderRadius.circular(22),
                ),
                child: LoadingDots(color: theme.muted, size: 7),
              ),
            ),
          );
        }
        final i = messages.length - 1 - (reversed - extra);
        return _bubble(context, theme, i);
      },
    );
  }

  Widget _bubble(BuildContext context, NiHiTheme theme, int i) {
    final message = messages[i];
    final mine = message.sender == null;
    bool sameAs(int other) =>
        other >= 0 &&
        other < messages.length &&
        messages[other].sender == message.sender;
    final joinsAbove = sameAs(i - 1), joinsBelow = sameAs(i + 1);
    const round = Radius.circular(20), tight = Radius.circular(6);
    final top = joinsAbove ? tight : round, bottom = joinsBelow ? tight : round;
    final side = mine
        ? AlignmentDirectional.bottomEnd
        : AlignmentDirectional.bottomStart;
    return SpringBuilder(
      key: ValueKey(message.id),
      from: i == messages.length - 1 ? 0.5 : 1,
      value: 1,
      spring: theme.bouncy,
      builder: (context, t, child) => Transform.scale(
        scale: t,
        alignment: side.resolve(Directionality.of(context)),
        child: child,
      ),
      child: Semantics(
        label: '${message.sender ?? 'You'}: ${message.text}',
        value: message.status,
        liveRegion: !mine && i == messages.length - 1,
        excludeSemantics: true,
        child: Align(
          alignment: side,
          child: FractionallySizedBox(
            widthFactor: 0.8,
            child: Column(
              crossAxisAlignment: mine
                  ? CrossAxisAlignment.end
                  : CrossAxisAlignment.start,
              children: [
                if (!mine && !joinsAbove)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(14, 10, 14, 3),
                    child: Text(
                      message.sender!,
                      style: TextStyle(color: theme.muted, fontSize: 13),
                    ),
                  ),
                Container(
                  margin: EdgeInsets.only(
                    top: joinsAbove ? 3 : (mine ? 10 : 0),
                  ),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 15,
                    vertical: 9,
                  ),
                  decoration: BoxDecoration(
                    color: mine ? theme.accent : theme.fill,
                    borderRadius: BorderRadiusDirectional.only(
                      topStart: mine ? round : top,
                      bottomStart: mine ? round : bottom,
                      topEnd: mine ? top : round,
                      bottomEnd: mine ? bottom : round,
                    ),
                  ),
                  child: Text(
                    message.text,
                    style: TextStyle(
                      color: mine ? theme.onAccent : theme.onSurface,
                      fontSize: 16,
                      height: 1.35,
                    ),
                  ),
                ),
                if (message.status != null)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(6, 4, 6, 0),
                    child: Text(
                      message.status!,
                      style: TextStyle(color: theme.muted, fontSize: 13),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
