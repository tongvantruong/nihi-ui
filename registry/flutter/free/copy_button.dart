// ---nihi
// title: Copy Button
// description: Copies text to the clipboard and turns into a check mark to confirm it.
// category: buttons
// tags: copy, clipboard, code, share, link, confirm
// use: People take a code, link or address somewhere else.
// avoid: The text is short and easy to select, and copying is rare.
// keys: Enter or Space = Copies the text
// a11y: "Copied" is announced, so the result doesn't depend on seeing the icon.
// motion: The icon flips into a check mark and flips back after two seconds.
// ---

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// Copies [text] when pressed.
///
/// ```dart
/// CopyButton(text: inviteLink, label: 'Copy link')
/// ```
class CopyButton extends StatefulWidget {
  /// Creates a copy button.
  const CopyButton({
    super.key,
    required this.text,
    this.label = 'Copy',
    this.copiedLabel = 'Copied',
    this.onCopied,
  });

  /// What to put on the clipboard.
  final String text;

  /// Label before copying.
  final String label;

  /// Label after copying.
  final String copiedLabel;

  /// Called after the text is on the clipboard.
  final VoidCallback? onCopied;

  @override
  State<CopyButton> createState() => _CopyButtonState();
}

class _CopyButtonState extends State<CopyButton> {
  bool _copied = false;
  Timer? _reset;

  Future<void> _copy() async {
    await Clipboard.setData(ClipboardData(text: widget.text));
    if (!mounted) return;
    widget.onCopied?.call();
    setState(() => _copied = true);
    _reset?.cancel();
    _reset = Timer(const Duration(seconds: 2), () {
      if (mounted) setState(() => _copied = false);
    });
  }

  @override
  void dispose() {
    _reset?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    Widget label(String text, bool shown) => AnimatedOpacity(
      opacity: shown ? 1 : 0,
      duration: const Duration(milliseconds: 140),
      child: Text(
        text,
        style: TextStyle(color: theme.onSurface, fontWeight: FontWeight.w500),
      ),
    );
    return Semantics(
      liveRegion: _copied,
      child: Pressable(
        onTap: _copy,
        semanticLabel: _copied ? widget.copiedLabel : widget.label,
        radius: 24,
        haptics: true,
        child: Container(
          constraints: const BoxConstraints(minHeight: 48),
          padding: const EdgeInsets.symmetric(horizontal: 18),
          decoration: BoxDecoration(
            color: theme.fill,
            borderRadius: BorderRadius.circular(24),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            spacing: 10,
            children: [
              SpringBuilder(
                value: _copied ? 1 : 0,
                spring: theme.bouncy,
                builder: (context, t, _) => Transform.scale(
                  scaleX: (1 - 2 * t).abs(),
                  child: Icon(
                    t < 0.5 ? Icons.copy_rounded : Icons.check_rounded,
                    size: 19,
                    color: t < 0.5 ? theme.onSurface : theme.success,
                  ),
                ),
              ),
              // Both labels share the space, so the width never jumps.
              Flexible(
                child: Stack(
                  children: [
                    label(widget.label, !_copied),
                    label(widget.copiedLabel, _copied),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
