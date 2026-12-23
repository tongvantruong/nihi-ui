// ---nihi
// title: Money Input
// description: A large centered amount that groups its thousands and pops in each new digit.
// category: inputs
// tags: money, amount, currency, payment, transfer, price, cash
// use: The amount is the point of the screen, as in a transfer or a tip.
// avoid: The price is one of many fields. Use Spring Text Field with a number keyboard.
// keys: 0 to 9 = Types digits | Backspace = Removes the last digit
// a11y: Read as one amount with its currency rather than digit by digit.
// motion: New digits rise into place, and the text shrinks to fit long amounts.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'spring_builder.dart';

/// Types an amount in cents, so there is no decimal point to get wrong.
///
/// ```dart
/// MoneyInput(
///   cents: cents,
///   symbol: '€',
///   onChanged: (value) => setState(() => cents = value),
/// )
/// ```
class MoneyInput extends StatefulWidget {
  /// Creates a money input.
  const MoneyInput({
    super.key,
    required this.cents,
    required this.onChanged,
    this.symbol = r'$',
    this.maxCents = 99999999,
    this.semanticLabel = 'Amount',
    this.autofocus = false,
  });

  /// The amount in the smallest unit.
  final int cents;

  /// Called with the new amount.
  final ValueChanged<int> onChanged;

  /// Currency sign before the amount.
  final String symbol;

  /// Larger amounts can't be typed.
  final int maxCents;

  /// What the amount is for, read by screen readers.
  final String semanticLabel;

  /// Whether to open the keyboard right away.
  final bool autofocus;

  /// Formats cents as "1,234.50".
  static String format(int cents) {
    final whole = '${cents ~/ 100}'.replaceAllMapped(
      RegExp(r'\B(?=(\d{3})+$)'),
      (_) => ',',
    );
    return '$whole.${'${cents % 100}'.padLeft(2, '0')}';
  }

  @override
  State<MoneyInput> createState() => _MoneyInputState();
}

class _MoneyInputState extends State<MoneyInput> {
  late final TextEditingController _text = TextEditingController(
    text: '${widget.cents}',
  );
  final FocusNode _focus = FocusNode();

  @override
  void didUpdateWidget(MoneyInput oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (int.tryParse(_text.text) != widget.cents) _write(widget.cents);
  }

  @override
  void dispose() {
    _text.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _write(int cents) => _text.value = TextEditingValue(
    text: '$cents',
    selection: TextSelection.collapsed(offset: '$cents'.length),
  );

  void _onChanged(String text) {
    final cents = int.tryParse(text) ?? 0;
    if (cents > widget.maxCents) return _write(widget.cents);
    _write(cents);
    if (cents != widget.cents) widget.onChanged(cents);
  }

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    final amount = MoneyInput.format(widget.cents);
    return Stack(
      alignment: Alignment.center,
      children: [
        ExcludeSemantics(
          child: ListenableBuilder(
            listenable: _focus,
            builder: (context, _) => Container(
              padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 12),
              decoration: BoxDecoration(
                border: Border(
                  bottom: BorderSide(
                    color: _focus.hasFocus ? theme.accent : theme.line,
                    width: 2,
                  ),
                ),
              ),
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: DefaultTextStyle.merge(
                  style: TextStyle(
                    color: widget.cents == 0 ? theme.muted : theme.onSurface,
                    fontSize: 56,
                    height: 1.1,
                    letterSpacing: -1.5,
                    fontWeight: FontWeight.w500,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                  child: Row(
                    textDirection: TextDirection.ltr,
                    children: [
                      Text(widget.symbol),
                      for (var i = 0; i < amount.length; i++)
                        SpringBuilder(
                          // Counted from the end, so only the new digit moves.
                          key: ValueKey('${amount.length - i}${amount[i]}'),
                          from: 14,
                          value: 0,
                          spring: theme.snappy,
                          builder: (context, dy, child) => Transform.translate(
                            offset: Offset(0, dy),
                            child: child,
                          ),
                          child: Text(amount[i]),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
        // The real text field, invisible on top of the drawn amount.
        Positioned.fill(
          child: Semantics(
            label: '${widget.semanticLabel}, ${widget.symbol}$amount',
            child: TextField(
              controller: _text,
              focusNode: _focus,
              autofocus: widget.autofocus,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              onChanged: _onChanged,
              showCursor: false,
              enableInteractiveSelection: false,
              expands: true,
              maxLines: null,
              style: const TextStyle(color: Color(0x00000000), fontSize: 1),
              decoration: const InputDecoration(border: InputBorder.none),
            ),
          ),
        ),
      ],
    );
  }
}
