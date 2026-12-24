// ---nihi
// title: QR Code
// description: A QR code drawn from any text, with rounded modules that sweep in from the corner. Encodes on the device with no package.
// category: display
// tags: qr, qr code, scan, share, link, invite, recovery, barcode
// use: Sharing a link, an invite or a recovery code with another phone's camera.
// avoid: The text is longer than a few hundred characters. Big codes are hard to scan, so share a link instead.
// a11y: Announced as an image with your label. Show the same text next to it for people who can't scan.
// motion: Modules grow in a diagonal sweep when the code appears or changes. Reduced motion shows it at once.
// ---

import 'dart:convert' show utf8;
import 'dart:math' as math;

import 'package:flutter/widgets.dart';

import '../theme/nihi_theme.dart';

/// How much of the code can be damaged and still scan: about 7%, 15%, 25%
/// or 30%. Higher levels make bigger codes.
enum QrLevel { low, medium, quartile, high }

/// A QR code for [data].
///
/// ```dart
/// QrCode(
///   data: 'https://ui.nihicode.com',
///   semanticLabel: 'QR code for ui.nihicode.com',
/// )
/// ```
class QrCode extends StatefulWidget {
  /// Creates a QR code.
  const QrCode({
    super.key,
    required this.data,
    required this.semanticLabel,
    this.size = 200,
    this.level = QrLevel.medium,
    this.color = const Color(0xFF16181D),
    this.background = const Color(0xFFFFFFFF),
  });

  /// The text to encode, such as a link.
  final String data;

  /// What screen readers announce.
  final String semanticLabel;

  /// Width and height, including the quiet margin scanners need.
  final double size;

  /// Error correction. [QrLevel.medium] suits screens.
  final QrLevel level;

  /// Module color. Keep it much darker than [background]: many scanners
  /// can't read light codes on dark backgrounds.
  final Color color;

  /// Background, including the margin.
  final Color background;

  @override
  State<QrCode> createState() => _QrCodeState();
}

class _QrCodeState extends State<QrCode> with SingleTickerProviderStateMixin {
  late final AnimationController _sweep = AnimationController.unbounded(
    vsync: this,
  );
  late List<List<bool>> _modules = QrMatrix.encode(widget.data, widget.level);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_sweep.value == 0) _play();
  }

  @override
  void didUpdateWidget(QrCode oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.data != widget.data || oldWidget.level != widget.level) {
      _modules = QrMatrix.encode(widget.data, widget.level);
      _sweep.value = 0;
      _play();
    }
  }

  void _play() {
    if (MediaQuery.disableAnimationsOf(context)) {
      _sweep.value = 1;
    } else {
      _sweep.springTo(1, NiHiTheme.of(context).smooth);
    }
  }

  @override
  void dispose() {
    _sweep.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      image: true,
      label: widget.semanticLabel,
      child: ExcludeSemantics(
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: widget.background,
            borderRadius: BorderRadius.circular(
              NiHiTheme.of(context).radiusMedium,
            ),
          ),
          child: SizedBox.square(
            dimension: widget.size,
            child: CustomPaint(
              painter: _QrPainter(_modules, _sweep, widget.color),
            ),
          ),
        ),
      ),
    );
  }
}

class _QrPainter extends CustomPainter {
  _QrPainter(this.modules, this.sweep, this.color) : super(repaint: sweep);

  final List<List<bool>> modules;
  final Animation<double> sweep;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final n = modules.length;
    // Four modules of quiet margin on every side.
    final cell = size.width / (n + 8);
    final paint = Paint()..color = color;
    final t = sweep.value;
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        if (!modules[y][x]) continue;
        // Each module starts a little after the one before it, from the
        // top left, so the code sweeps in diagonally.
        final grow = ((t * 1.6 - (x + y) / (2 * n) * 0.6)).clamp(0.0, 1.0);
        if (grow <= 0) continue;
        final side = cell * (0.25 + 0.75 * grow) * 0.98;
        final center = Offset((x + 4.5) * cell, (y + 4.5) * cell);
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCenter(center: center, width: side, height: side),
            Radius.circular(side * 0.3),
          ),
          paint,
        );
      }
    }
  }

  @override
  bool shouldRepaint(_QrPainter oldDelegate) =>
      oldDelegate.modules != modules || oldDelegate.color != color;
}

/// QR code encoding (ISO/IEC 18004, byte mode, versions 1 to 40).
abstract final class QrMatrix {
  /// The modules of a QR code for [text], true where dark, row by row.
  /// [mask] forces a mask pattern from 0 to 7; by default the one with the
  /// lowest penalty is used, as the standard asks.
  static List<List<bool>> encode(
    String text, [
    QrLevel level = QrLevel.medium,
    int? mask,
  ]) {
    final bytes = utf8.encode(text);
    var version = 1;
    while (true) {
      if (version > 40) {
        throw ArgumentError('Text is too long for a QR code.');
      }
      final need = 4 + (version < 10 ? 8 : 16) + bytes.length * 8;
      if (need <= _dataCodewords(version, level) * 8) break;
      version++;
    }
    final data = _codewords(bytes, version, level);
    final size = version * 4 + 17;
    final modules = List.generate(size, (_) => List.filled(size, false));
    final reserved = List.generate(size, (_) => List.filled(size, false));
    void set(int x, int y, bool dark) {
      modules[y][x] = dark;
      reserved[y][x] = true;
    }

    // Finder patterns with their separators.
    for (final (cx, cy) in [(3, 3), (size - 4, 3), (3, size - 4)]) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          final x = cx + dx, y = cy + dy;
          if (x < 0 || y < 0 || x >= size || y >= size) continue;
          final d = math.max(dx.abs(), dy.abs());
          set(x, y, d != 2 && d != 4);
        }
      }
    }
    // Timing patterns.
    for (var i = 8; i < size - 8; i++) {
      set(6, i, i.isEven);
      set(i, 6, i.isEven);
    }
    // Alignment patterns.
    final align = _alignment(version, size);
    for (var i = 0; i < align.length; i++) {
      for (var j = 0; j < align.length; j++) {
        final last = align.length - 1;
        // The three corners hold finder patterns.
        if ((i == 0 && j == 0) ||
            (i == 0 && j == last) ||
            (i == last && j == 0)) {
          continue;
        }
        final ax = align[j], ay = align[i];
        for (var dy = -2; dy <= 2; dy++) {
          for (var dx = -2; dx <= 2; dx++) {
            set(ax + dx, ay + dy, math.max(dx.abs(), dy.abs()) != 1);
          }
        }
      }
    }
    // Format and version areas, filled in later.
    _format(set, size, level, 0);
    if (version >= 7) _version(set, size, version);

    // Data, in two-module columns zigzagging up and down from the right.
    var bit = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right == 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          final x = right - j;
          final upward = ((right + 1) & 2) == 0;
          final y = upward ? size - 1 - vert : vert;
          if (reserved[y][x]) continue;
          if (bit < data.length * 8) {
            modules[y][x] = (data[bit >> 3] >> (7 - (bit & 7))) & 1 == 1;
          }
          bit++;
        }
      }
    }

    List<List<bool>> masked(int m) {
      final out = [
        for (final row in modules) [...row],
      ];
      for (var y = 0; y < size; y++) {
        for (var x = 0; x < size; x++) {
          if (!reserved[y][x] && _maskBit(m, x, y)) out[y][x] = !out[y][x];
        }
      }
      _format((x, y, dark) => out[y][x] = dark, size, level, m);
      return out;
    }

    if (mask != null) return masked(mask);
    List<List<bool>>? best;
    var lowest = 1 << 30;
    for (var m = 0; m < 8; m++) {
      final candidate = masked(m);
      final score = _penalty(candidate);
      if (score < lowest) {
        lowest = score;
        best = candidate;
      }
    }
    return best!;
  }

  // Per version and level (L, M, Q, H): error codewords per block, then
  // blocks and data codewords in each of the two block groups.
  static const List<int> _blocks = [
    7,
    1,
    19,
    0,
    0,
    10,
    1,
    16,
    0,
    0,
    13,
    1,
    13,
    0,
    0,
    17,
    1,
    9,
    0,
    0,
    10,
    1,
    34,
    0,
    0,
    16,
    1,
    28,
    0,
    0,
    22,
    1,
    22,
    0,
    0,
    28,
    1,
    16,
    0,
    0,
    15,
    1,
    55,
    0,
    0,
    26,
    1,
    44,
    0,
    0,
    18,
    2,
    17,
    0,
    0,
    22,
    2,
    13,
    0,
    0,
    20,
    1,
    80,
    0,
    0,
    18,
    2,
    32,
    0,
    0,
    26,
    2,
    24,
    0,
    0,
    16,
    4,
    9,
    0,
    0,
    26,
    1,
    108,
    0,
    0,
    24,
    2,
    43,
    0,
    0,
    18,
    2,
    15,
    2,
    16,
    22,
    2,
    11,
    2,
    12,
    18,
    2,
    68,
    0,
    0,
    16,
    4,
    27,
    0,
    0,
    24,
    4,
    19,
    0,
    0,
    28,
    4,
    15,
    0,
    0,
    20,
    2,
    78,
    0,
    0,
    18,
    4,
    31,
    0,
    0,
    18,
    2,
    14,
    4,
    15,
    26,
    4,
    13,
    1,
    14,
    24,
    2,
    97,
    0,
    0,
    22,
    2,
    38,
    2,
    39,
    22,
    4,
    18,
    2,
    19,
    26,
    4,
    14,
    2,
    15,
    30,
    2,
    116,
    0,
    0,
    22,
    3,
    36,
    2,
    37,
    20,
    4,
    16,
    4,
    17,
    24,
    4,
    12,
    4,
    13,
    18,
    2,
    68,
    2,
    69,
    26,
    4,
    43,
    1,
    44,
    24,
    6,
    19,
    2,
    20,
    28,
    6,
    15,
    2,
    16,
    20,
    4,
    81,
    0,
    0,
    30,
    1,
    50,
    4,
    51,
    28,
    4,
    22,
    4,
    23,
    24,
    3,
    12,
    8,
    13,
    24,
    2,
    92,
    2,
    93,
    22,
    6,
    36,
    2,
    37,
    26,
    4,
    20,
    6,
    21,
    28,
    7,
    14,
    4,
    15,
    26,
    4,
    107,
    0,
    0,
    22,
    8,
    37,
    1,
    38,
    24,
    8,
    20,
    4,
    21,
    22,
    12,
    11,
    4,
    12,
    30,
    3,
    115,
    1,
    116,
    24,
    4,
    40,
    5,
    41,
    20,
    11,
    16,
    5,
    17,
    24,
    11,
    12,
    5,
    13,
    22,
    5,
    87,
    1,
    88,
    24,
    5,
    41,
    5,
    42,
    30,
    5,
    24,
    7,
    25,
    24,
    11,
    12,
    0,
    0,
    24,
    5,
    98,
    1,
    99,
    28,
    7,
    45,
    3,
    46,
    24,
    15,
    19,
    2,
    20,
    30,
    3,
    15,
    13,
    16,
    28,
    1,
    107,
    5,
    108,
    28,
    10,
    46,
    1,
    47,
    28,
    1,
    22,
    15,
    23,
    28,
    2,
    14,
    17,
    15,
    30,
    5,
    120,
    1,
    121,
    26,
    9,
    43,
    4,
    44,
    28,
    17,
    22,
    1,
    23,
    28,
    2,
    14,
    19,
    15,
    28,
    3,
    113,
    4,
    114,
    26,
    3,
    44,
    11,
    45,
    26,
    17,
    21,
    4,
    22,
    26,
    9,
    13,
    16,
    14,
    28,
    3,
    107,
    5,
    108,
    26,
    3,
    41,
    13,
    42,
    30,
    15,
    24,
    5,
    25,
    28,
    15,
    15,
    10,
    16,
    28,
    4,
    116,
    4,
    117,
    26,
    17,
    42,
    0,
    0,
    28,
    17,
    22,
    6,
    23,
    30,
    19,
    16,
    6,
    17,
    28,
    2,
    111,
    7,
    112,
    28,
    17,
    46,
    0,
    0,
    30,
    7,
    24,
    16,
    25,
    24,
    34,
    13,
    0,
    0,
    30,
    4,
    121,
    5,
    122,
    28,
    4,
    47,
    14,
    48,
    30,
    11,
    24,
    14,
    25,
    30,
    16,
    15,
    14,
    16,
    30,
    6,
    117,
    4,
    118,
    28,
    6,
    45,
    14,
    46,
    30,
    11,
    24,
    16,
    25,
    30,
    30,
    16,
    2,
    17,
    26,
    8,
    106,
    4,
    107,
    28,
    8,
    47,
    13,
    48,
    30,
    7,
    24,
    22,
    25,
    30,
    22,
    15,
    13,
    16,
    28,
    10,
    114,
    2,
    115,
    28,
    19,
    46,
    4,
    47,
    28,
    28,
    22,
    6,
    23,
    30,
    33,
    16,
    4,
    17,
    30,
    8,
    122,
    4,
    123,
    28,
    22,
    45,
    3,
    46,
    30,
    8,
    23,
    26,
    24,
    30,
    12,
    15,
    28,
    16,
    30,
    3,
    117,
    10,
    118,
    28,
    3,
    45,
    23,
    46,
    30,
    4,
    24,
    31,
    25,
    30,
    11,
    15,
    31,
    16,
    30,
    7,
    116,
    7,
    117,
    28,
    21,
    45,
    7,
    46,
    30,
    1,
    23,
    37,
    24,
    30,
    19,
    15,
    26,
    16,
    30,
    5,
    115,
    10,
    116,
    28,
    19,
    47,
    10,
    48,
    30,
    15,
    24,
    25,
    25,
    30,
    23,
    15,
    25,
    16,
    30,
    13,
    115,
    3,
    116,
    28,
    2,
    46,
    29,
    47,
    30,
    42,
    24,
    1,
    25,
    30,
    23,
    15,
    28,
    16,
    30,
    17,
    115,
    0,
    0,
    28,
    10,
    46,
    23,
    47,
    30,
    10,
    24,
    35,
    25,
    30,
    19,
    15,
    35,
    16,
    30,
    17,
    115,
    1,
    116,
    28,
    14,
    46,
    21,
    47,
    30,
    29,
    24,
    19,
    25,
    30,
    11,
    15,
    46,
    16,
    30,
    13,
    115,
    6,
    116,
    28,
    14,
    46,
    23,
    47,
    30,
    44,
    24,
    7,
    25,
    30,
    59,
    16,
    1,
    17,
    30,
    12,
    121,
    7,
    122,
    28,
    12,
    47,
    26,
    48,
    30,
    39,
    24,
    14,
    25,
    30,
    22,
    15,
    41,
    16,
    30,
    6,
    121,
    14,
    122,
    28,
    6,
    47,
    34,
    48,
    30,
    46,
    24,
    10,
    25,
    30,
    2,
    15,
    64,
    16,
    30,
    17,
    122,
    4,
    123,
    28,
    29,
    46,
    14,
    47,
    30,
    49,
    24,
    10,
    25,
    30,
    24,
    15,
    46,
    16,
    30,
    4,
    122,
    18,
    123,
    28,
    13,
    46,
    32,
    47,
    30,
    48,
    24,
    14,
    25,
    30,
    42,
    15,
    32,
    16,
    30,
    20,
    117,
    4,
    118,
    28,
    40,
    47,
    7,
    48,
    30,
    43,
    24,
    22,
    25,
    30,
    10,
    15,
    67,
    16,
    30,
    19,
    118,
    6,
    119,
    28,
    18,
    47,
    31,
    48,
    30,
    34,
    24,
    34,
    25,
    30,
    20,
    15,
    61,
    16,
  ];

  static int _row(int version, QrLevel level) =>
      ((version - 1) * 4 + level.index) * 5;

  static int _dataCodewords(int version, QrLevel level) {
    final r = _row(version, level);
    return _blocks[r + 1] * _blocks[r + 2] + _blocks[r + 3] * _blocks[r + 4];
  }

  static List<int> _codewords(List<int> bytes, int version, QrLevel level) {
    final capacity = _dataCodewords(version, level);
    final bits = <int>[];
    void put(int value, int length) {
      for (var i = length - 1; i >= 0; i--) {
        bits.add((value >> i) & 1);
      }
    }

    put(4, 4); // byte mode
    put(bytes.length, version < 10 ? 8 : 16);
    for (final b in bytes) {
      put(b, 8);
    }
    put(0, math.min(4, capacity * 8 - bits.length));
    while (bits.length % 8 != 0) {
      bits.add(0);
    }
    final data = <int>[
      for (var i = 0; i < bits.length; i += 8)
        bits.sublist(i, i + 8).fold(0, (a, b) => a << 1 | b),
    ];
    for (var pad = 0xEC; data.length < capacity; pad ^= 0xEC ^ 0x11) {
      data.add(pad);
    }

    final r = _row(version, level);
    final ec = _blocks[r];
    final divisor = _generator(ec);
    final blocks = <List<int>>[];
    final checks = <List<int>>[];
    var at = 0;
    for (final (count, length) in [
      (_blocks[r + 1], _blocks[r + 2]),
      (_blocks[r + 3], _blocks[r + 4]),
    ]) {
      for (var i = 0; i < count; i++) {
        final block = data.sublist(at, at + length);
        at += length;
        blocks.add(block);
        checks.add(_remainder(block, divisor));
      }
    }
    final longest = blocks.map((b) => b.length).reduce(math.max);
    return [
      for (var i = 0; i < longest; i++)
        for (final b in blocks)
          if (i < b.length) b[i],
      for (var i = 0; i < ec; i++)
        for (final c in checks) c[i],
    ];
  }

  static int _mul(int a, int b) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >> 7) * 0x11D);
      z ^= ((b >> i) & 1) * a;
    }
    return z;
  }

  static List<int> _generator(int degree) {
    final result = List.filled(degree, 0)..[degree - 1] = 1;
    var root = 1;
    for (var i = 0; i < degree; i++) {
      for (var j = 0; j < degree; j++) {
        result[j] = _mul(result[j], root);
        if (j + 1 < degree) result[j] ^= result[j + 1];
      }
      root = _mul(root, 2);
    }
    return result;
  }

  static List<int> _remainder(List<int> data, List<int> divisor) {
    final result = List.filled(divisor.length, 0, growable: true);
    for (final b in data) {
      final factor = b ^ result.removeAt(0);
      result.add(0);
      for (var i = 0; i < result.length; i++) {
        result[i] ^= _mul(divisor[i], factor);
      }
    }
    return result;
  }

  static List<int> _alignment(int version, int size) {
    if (version == 1) return const [];
    final count = version ~/ 7 + 2;
    final step = version == 32
        ? 26
        : (version * 4 + count * 2 + 1) ~/ (count * 2 - 2) * 2;
    final result = [6];
    for (var pos = size - 7; result.length < count; pos -= step) {
      result.insert(1, pos);
    }
    return result;
  }

  static void _format(
    void Function(int x, int y, bool dark) set,
    int size,
    QrLevel level,
    int mask,
  ) {
    const levelBits = [1, 0, 3, 2]; // L, M, Q, H
    final data = levelBits[level.index] << 3 | mask;
    var rem = data;
    for (var i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    }
    final bits = (data << 10 | rem) ^ 0x5412;
    bool b(int i) => (bits >> i) & 1 == 1;
    for (var i = 0; i <= 5; i++) {
      set(8, i, b(i));
    }
    set(8, 7, b(6));
    set(8, 8, b(7));
    set(7, 8, b(8));
    for (var i = 9; i < 15; i++) {
      set(14 - i, 8, b(i));
    }
    for (var i = 0; i < 8; i++) {
      set(size - 1 - i, 8, b(i));
    }
    for (var i = 8; i < 15; i++) {
      set(8, size - 15 + i, b(i));
    }
    set(8, size - 8, true); // the dark module
  }

  static void _version(
    void Function(int x, int y, bool dark) set,
    int size,
    int version,
  ) {
    var rem = version;
    for (var i = 0; i < 12; i++) {
      rem = (rem << 1) ^ ((rem >> 11) * 0x1F25);
    }
    final bits = version << 12 | rem;
    for (var i = 0; i < 18; i++) {
      final dark = (bits >> i) & 1 == 1;
      final a = size - 11 + i % 3, b = i ~/ 3;
      set(a, b, dark);
      set(b, a, dark);
    }
  }

  static bool _maskBit(int mask, int x, int y) => switch (mask) {
    0 => (x + y) % 2 == 0,
    1 => y % 2 == 0,
    2 => x % 3 == 0,
    3 => (x + y) % 3 == 0,
    4 => (x ~/ 3 + y ~/ 2) % 2 == 0,
    5 => x * y % 2 + x * y % 3 == 0,
    6 => (x * y % 2 + x * y % 3) % 2 == 0,
    _ => ((x + y) % 2 + x * y % 3) % 2 == 0,
  };

  static int _penalty(List<List<bool>> m) {
    final n = m.length;
    var score = 0;
    const finder = [true, false, true, true, true, false, true];
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < n; i++) {
        bool at(int j) => pass == 0 ? m[i][j] : m[j][i];
        var run = 1;
        for (var j = 1; j <= n; j++) {
          if (j < n && at(j) == at(j - 1)) {
            run++;
          } else {
            if (run >= 5) score += run - 2;
            run = 1;
          }
        }
        // A finder-like 1:1:3:1:1 with four light modules on one side.
        for (var j = 0; j + 7 <= n; j++) {
          var match = true;
          for (var k = 0; k < 7 && match; k++) {
            match = at(j + k) == finder[k];
          }
          if (!match) continue;
          bool light(int from, int to) {
            for (var k = from; k < to; k++) {
              if (k >= 0 && k < n && at(k)) return false;
            }
            return true;
          }

          if (light(j - 4, j) || light(j + 7, j + 11)) score += 40;
        }
      }
    }
    var dark = 0;
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        if (m[y][x]) dark++;
        if (x + 1 < n &&
            y + 1 < n &&
            m[y][x] == m[y][x + 1] &&
            m[y][x] == m[y + 1][x] &&
            m[y][x] == m[y + 1][x + 1]) {
          score += 3;
        }
      }
    }
    final total = n * n;
    score += ((dark * 20 - total * 10).abs() + total - 1) ~/ total * 10 - 10;
    return score;
  }
}
