// ---nihi
// title: Message Composer
// description: A chat input that grows with its text and swaps the microphone for a send button as soon as there is something to send.
// category: inputs
// tags: chat, message, composer, textarea, send, comment, reply, ai prompt
// use: Chats, comments and prompts for an assistant.
// avoid: The text is a form answer. Use Spring Text Field.
// keys: Enter = Sends on a hardware keyboard | Shift Enter = Starts a new line
// motion: The send button springs in and the box grows line by line.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';
import 'spring_icon_button.dart';

/// A growing text box with a send button.
///
/// ```dart
/// MessageComposer(
///   hint: 'Message Mara',
///   onSend: (text) => chat.send(text),
///   onAttach: pickFile,
/// )
/// ```
class MessageComposer extends StatefulWidget {
  /// Creates a composer.
  const MessageComposer({
    super.key,
    required this.onSend,
    this.onAttach,
    this.onVoice,
    this.hint = 'Message',
    this.maxLines = 5,
  });

  /// Called with the trimmed text. The box empties itself.
  final ValueChanged<String> onSend;

  /// Shows a plus button when set.
  final VoidCallback? onAttach;

  /// Shows a microphone while the box is empty when set.
  final VoidCallback? onVoice;

  /// Shown while empty, and read as the field's name.
  final String hint;

  /// How tall the box grows before it scrolls.
  final int maxLines;

  @override
  State<MessageComposer> createState() => _MessageComposerState();
}

class _MessageComposerState extends State<MessageComposer> {
  final TextEditingController _text = TextEditingController();
  late final FocusNode _focus = FocusNode(onKeyEvent: _onKey);

  @override
  void dispose() {
    _text.dispose();
    _focus.dispose();
    super.dispose();
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent ||
        event.logicalKey != LogicalKeyboardKey.enter ||
        HardwareKeyboard.instance.isShiftPressed ||
        // Enter also confirms a word in Japanese or Chinese keyboards.
        _text.value.composing.isValid) {
      return KeyEventResult.ignored;
    }
    _send();
    return KeyEventResult.handled;
  }

  void _send() {
    final text = _text.text.trim();
    if (text.isEmpty) return;
    if (NiHiTheme.of(context).haptics) HapticFeedback.lightImpact();
    _text.clear();
    widget.onSend(text);
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    return Container(
      padding: const EdgeInsets.all(5),
      decoration: BoxDecoration(
        color: theme.fill,
        borderRadius: BorderRadius.circular(28),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          if (widget.onAttach != null)
            SpringIconButton(
              icon: Icons.add_rounded,
              semanticLabel: 'Attach',
              filled: false,
              size: 46,
              onPressed: widget.onAttach,
            )
          else
            const SizedBox(width: 12),
          Expanded(
            child: AnimatedSize(
              duration: MediaQuery.disableAnimationsOf(context)
                  ? const Duration(milliseconds: 1)
                  : const Duration(milliseconds: 160),
              curve: Curves.easeOutCubic,
              alignment: Alignment.bottomCenter,
              child: TextField(
                controller: _text,
                focusNode: _focus,
                minLines: 1,
                maxLines: widget.maxLines,
                textCapitalization: TextCapitalization.sentences,
                cursorColor: theme.accent,
                style: TextStyle(color: theme.onSurface, fontSize: 16),
                decoration: InputDecoration(
                  isDense: true,
                  border: InputBorder.none,
                  hintText: widget.hint,
                  hintStyle: TextStyle(color: theme.muted),
                  contentPadding: const EdgeInsets.symmetric(
                    vertical: 13,
                    horizontal: 4,
                  ),
                ),
              ),
            ),
          ),
          ValueListenableBuilder(
            valueListenable: _text,
            builder: (context, value, _) {
              final ready = value.text.trim().isNotEmpty;
              if (!ready && widget.onVoice != null) {
                return SpringIconButton(
                  icon: Icons.mic_none_rounded,
                  semanticLabel: 'Record a voice message',
                  filled: false,
                  size: 46,
                  onPressed: widget.onVoice,
                );
              }
              return Pressable(
                onTap: ready ? _send : null,
                semanticLabel: 'Send',
                radius: 23,
                scale: 0.86,
                child: SpringBuilder(
                  from: 0.5,
                  value: ready ? 1 : 0.8,
                  spring: theme.bouncy,
                  builder: (context, t, child) =>
                      Transform.scale(scale: t, child: child),
                  child: Opacity(
                    opacity: ready ? 1 : 0.35,
                    child: Container(
                      width: 46,
                      height: 46,
                      decoration: BoxDecoration(
                        color: theme.accent,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        Icons.arrow_upward_rounded,
                        color: theme.onAccent,
                      ),
                    ),
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
