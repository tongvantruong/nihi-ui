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

import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Rect } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

/** How much of the code can be damaged and still scan: about 7%, 15%, 25% or 30%. */
export type QrLevel = 'low' | 'medium' | 'quartile' | 'high';

export interface QrCodeProps {
  /** The text to encode, such as a link. */
  data: string;
  /** What screen readers announce. */
  accessibilityLabel: string;
  /** Width and height, including the quiet margin scanners need. */
  size?: number;
  /** Error correction. 'medium' suits screens. */
  level?: QrLevel;
  /** Module color. Keep it much darker than background: many scanners can't read light codes on dark. */
  color?: string;
  /** Background, including the margin. */
  background?: string;
}

// The sweep is drawn as diagonal bands that grow one after another.
const BANDS = 8;

/**
 * A QR code for data.
 *
 * ```tsx
 * <QrCode data="https://ui.nihicode.com" accessibilityLabel="QR code for ui.nihicode.com" />
 * ```
 */
export function QrCode({
  data,
  accessibilityLabel,
  size = 200,
  level = 'medium',
  color = '#16181D',
  background = '#FFFFFF',
}: QrCodeProps) {
  const theme = useNiHiTheme();
  const modules = useMemo(() => encodeQr(data, level), [data, level]);
  const n = modules.length;
  // Four modules of quiet margin on every side.
  const cell = size / (n + 8);
  const bands = useMemo(() => {
    const out: { x: number; y: number }[][] = Array.from({ length: BANDS }, () => []);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        if (modules[y][x]) out[Math.min(BANDS - 1, Math.floor(((x + y) / (2 * n - 1)) * BANDS))].push({ x, y });
    return out;
  }, [modules, n]);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={[styles.box, { width: size, height: size, backgroundColor: background, borderRadius: theme.radiusMedium }]}
    >
      {bands.map((band, i) => (
        <Band key={`${data}|${level}|${i}`} index={i} cells={band} cell={cell} size={size} color={color} />
      ))}
    </View>
  );
}

function Band({
  index,
  cells,
  cell,
  size,
  color,
}: {
  index: number;
  cells: { x: number; y: number }[];
  cell: number;
  size: number;
  color: string;
}) {
  const theme = useNiHiTheme();
  const t = useSpring(1, { from: 0, delay: index * 45, spring: theme.smooth });
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, t.value * 1.4)),
    transform: [{ scale: 0.92 + 0.08 * t.value }],
  }));
  const side = cell * 0.98;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width={size} height={size}>
        {cells.map(({ x, y }) => (
          <Rect
            key={`${x},${y}`}
            x={(x + 4) * cell + (cell - side) / 2}
            y={(y + 4) * cell + (cell - side) / 2}
            width={side}
            height={side}
            rx={side * 0.3}
            fill={color}
          />
        ))}
      </Svg>
    </Animated.View>
  );
}

// QR code encoding (ISO/IEC 18004, byte mode, versions 1 to 40).

// Per version and level (L, M, Q, H): error codewords per block, then blocks and data codewords in each of the two block groups.
const BLOCKS = [
  7, 1, 19, 0, 0, 10, 1, 16, 0, 0, 13, 1, 13, 0, 0, 17, 1, 9, 0, 0, 10, 1, 34, 0, 0, 16, 1, 28, 0, 0, 22, 1, 22, 0, 0,
  28, 1, 16, 0, 0, 15, 1, 55, 0, 0, 26, 1, 44, 0, 0, 18, 2, 17, 0, 0, 22, 2, 13, 0, 0, 20, 1, 80, 0, 0, 18, 2, 32, 0, 0,
  26, 2, 24, 0, 0, 16, 4, 9, 0, 0, 26, 1, 108, 0, 0, 24, 2, 43, 0, 0, 18, 2, 15, 2, 16, 22, 2, 11, 2, 12, 18, 2, 68, 0,
  0, 16, 4, 27, 0, 0, 24, 4, 19, 0, 0, 28, 4, 15, 0, 0, 20, 2, 78, 0, 0, 18, 4, 31, 0, 0, 18, 2, 14, 4, 15, 26, 4, 13,
  1, 14, 24, 2, 97, 0, 0, 22, 2, 38, 2, 39, 22, 4, 18, 2, 19, 26, 4, 14, 2, 15, 30, 2, 116, 0, 0, 22, 3, 36, 2, 37, 20,
  4, 16, 4, 17, 24, 4, 12, 4, 13, 18, 2, 68, 2, 69, 26, 4, 43, 1, 44, 24, 6, 19, 2, 20, 28, 6, 15, 2, 16, 20, 4, 81, 0,
  0, 30, 1, 50, 4, 51, 28, 4, 22, 4, 23, 24, 3, 12, 8, 13, 24, 2, 92, 2, 93, 22, 6, 36, 2, 37, 26, 4, 20, 6, 21, 28, 7,
  14, 4, 15, 26, 4, 107, 0, 0, 22, 8, 37, 1, 38, 24, 8, 20, 4, 21, 22, 12, 11, 4, 12, 30, 3, 115, 1, 116, 24, 4, 40, 5,
  41, 20, 11, 16, 5, 17, 24, 11, 12, 5, 13, 22, 5, 87, 1, 88, 24, 5, 41, 5, 42, 30, 5, 24, 7, 25, 24, 11, 12, 0, 0, 24,
  5, 98, 1, 99, 28, 7, 45, 3, 46, 24, 15, 19, 2, 20, 30, 3, 15, 13, 16, 28, 1, 107, 5, 108, 28, 10, 46, 1, 47, 28, 1,
  22, 15, 23, 28, 2, 14, 17, 15, 30, 5, 120, 1, 121, 26, 9, 43, 4, 44, 28, 17, 22, 1, 23, 28, 2, 14, 19, 15, 28, 3, 113,
  4, 114, 26, 3, 44, 11, 45, 26, 17, 21, 4, 22, 26, 9, 13, 16, 14, 28, 3, 107, 5, 108, 26, 3, 41, 13, 42, 30, 15, 24, 5,
  25, 28, 15, 15, 10, 16, 28, 4, 116, 4, 117, 26, 17, 42, 0, 0, 28, 17, 22, 6, 23, 30, 19, 16, 6, 17, 28, 2, 111, 7,
  112, 28, 17, 46, 0, 0, 30, 7, 24, 16, 25, 24, 34, 13, 0, 0, 30, 4, 121, 5, 122, 28, 4, 47, 14, 48, 30, 11, 24, 14, 25,
  30, 16, 15, 14, 16, 30, 6, 117, 4, 118, 28, 6, 45, 14, 46, 30, 11, 24, 16, 25, 30, 30, 16, 2, 17, 26, 8, 106, 4, 107,
  28, 8, 47, 13, 48, 30, 7, 24, 22, 25, 30, 22, 15, 13, 16, 28, 10, 114, 2, 115, 28, 19, 46, 4, 47, 28, 28, 22, 6, 23,
  30, 33, 16, 4, 17, 30, 8, 122, 4, 123, 28, 22, 45, 3, 46, 30, 8, 23, 26, 24, 30, 12, 15, 28, 16, 30, 3, 117, 10, 118,
  28, 3, 45, 23, 46, 30, 4, 24, 31, 25, 30, 11, 15, 31, 16, 30, 7, 116, 7, 117, 28, 21, 45, 7, 46, 30, 1, 23, 37, 24,
  30, 19, 15, 26, 16, 30, 5, 115, 10, 116, 28, 19, 47, 10, 48, 30, 15, 24, 25, 25, 30, 23, 15, 25, 16, 30, 13, 115, 3,
  116, 28, 2, 46, 29, 47, 30, 42, 24, 1, 25, 30, 23, 15, 28, 16, 30, 17, 115, 0, 0, 28, 10, 46, 23, 47, 30, 10, 24, 35,
  25, 30, 19, 15, 35, 16, 30, 17, 115, 1, 116, 28, 14, 46, 21, 47, 30, 29, 24, 19, 25, 30, 11, 15, 46, 16, 30, 13, 115,
  6, 116, 28, 14, 46, 23, 47, 30, 44, 24, 7, 25, 30, 59, 16, 1, 17, 30, 12, 121, 7, 122, 28, 12, 47, 26, 48, 30, 39, 24,
  14, 25, 30, 22, 15, 41, 16, 30, 6, 121, 14, 122, 28, 6, 47, 34, 48, 30, 46, 24, 10, 25, 30, 2, 15, 64, 16, 30, 17,
  122, 4, 123, 28, 29, 46, 14, 47, 30, 49, 24, 10, 25, 30, 24, 15, 46, 16, 30, 4, 122, 18, 123, 28, 13, 46, 32, 47, 30,
  48, 24, 14, 25, 30, 42, 15, 32, 16, 30, 20, 117, 4, 118, 28, 40, 47, 7, 48, 30, 43, 24, 22, 25, 30, 10, 15, 67, 16,
  30, 19, 118, 6, 119, 28, 18, 47, 31, 48, 30, 34, 24, 34, 25, 30, 20, 15, 61, 16,
];
const LEVELS: QrLevel[] = ['low', 'medium', 'quartile', 'high'];

const row = (version: number, level: QrLevel) => ((version - 1) * 4 + LEVELS.indexOf(level)) * 5;
const dataCodewords = (version: number, level: QrLevel) => {
  const r = row(version, level);
  return BLOCKS[r + 1] * BLOCKS[r + 2] + BLOCKS[r + 3] * BLOCKS[r + 4];
};

function utf8(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    let c = ch.codePointAt(0)!;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}

function mul(a: number, b: number) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >> 7) * 0x11d);
    z ^= ((b >> i) & 1) * a;
  }
  return z;
}

function generator(degree: number) {
  const result = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = mul(result[j], root);
      if (j + 1 < degree) result[j] ^= result[j + 1];
    }
    root = mul(root, 2);
  }
  return result;
}

function remainder(data: number[], divisor: number[]) {
  const result = new Array<number>(divisor.length).fill(0);
  for (const b of data) {
    const factor = b ^ result.shift()!;
    result.push(0);
    for (let i = 0; i < result.length; i++) result[i] ^= mul(divisor[i], factor);
  }
  return result;
}

function codewords(bytes: number[], version: number, level: QrLevel) {
  const capacity = dataCodewords(version, level);
  const bits: number[] = [];
  const put = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >> i) & 1);
  };
  put(4, 4); // byte mode
  put(bytes.length, version < 10 ? 8 : 16);
  for (const b of bytes) put(b, 8);
  put(0, Math.min(4, capacity * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

  const r = row(version, level);
  const ec = BLOCKS[r];
  const divisor = generator(ec);
  const blocks: number[][] = [];
  const checks: number[][] = [];
  let at = 0;
  for (const [count, length] of [
    [BLOCKS[r + 1], BLOCKS[r + 2]],
    [BLOCKS[r + 3], BLOCKS[r + 4]],
  ]) {
    for (let i = 0; i < count; i++) {
      const block = data.slice(at, at + length);
      at += length;
      blocks.push(block);
      checks.push(remainder(block, divisor));
    }
  }
  const out: number[] = [];
  const longest = Math.max(...blocks.map((b) => b.length));
  for (let i = 0; i < longest; i++) for (const b of blocks) if (i < b.length) out.push(b[i]);
  for (let i = 0; i < ec; i++) for (const c of checks) out.push(c[i]);
  return out;
}

function alignment(version: number, size: number) {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.floor((version * 4 + count * 2 + 1) / (count * 2 - 2)) * 2;
  const result = [6];
  for (let pos = size - 7; result.length < count; pos -= step) result.splice(1, 0, pos);
  return result;
}

type Set = (x: number, y: number, dark: boolean) => void;

function format(set: Set, size: number, level: QrLevel, mask: number) {
  const levelBits = [1, 0, 3, 2]; // L, M, Q, H
  const data = (levelBits[LEVELS.indexOf(level)] << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
  const bits = ((data << 10) | rem) ^ 0x5412;
  const b = (i: number) => ((bits >> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) set(8, i, b(i));
  set(8, 7, b(6));
  set(8, 8, b(7));
  set(7, 8, b(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, b(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, b(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, b(i));
  set(8, size - 8, true); // the dark module
}

function versionInfo(set: Set, size: number, version: number) {
  let rem = version;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
  const bits = (version << 12) | rem;
  for (let i = 0; i < 18; i++) {
    const dark = ((bits >> i) & 1) === 1;
    const a = size - 11 + (i % 3);
    const b = Math.floor(i / 3);
    set(a, b, dark);
    set(b, a, dark);
  }
}

function maskBit(mask: number, x: number, y: number) {
  switch (mask) {
    case 0:
      return (x + y) % 2 === 0;
    case 1:
      return y % 2 === 0;
    case 2:
      return x % 3 === 0;
    case 3:
      return (x + y) % 3 === 0;
    case 4:
      return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5:
      return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6:
      return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    default:
      return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
  }
}

function penalty(m: boolean[][]) {
  const n = m.length;
  let score = 0;
  const finder = [true, false, true, true, true, false, true];
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      const at = (j: number) => (pass === 0 ? m[i][j] : m[j][i]);
      let run = 1;
      for (let j = 1; j <= n; j++) {
        if (j < n && at(j) === at(j - 1)) run++;
        else {
          if (run >= 5) score += run - 2;
          run = 1;
        }
      }
      // A finder-like 1:1:3:1:1 with four light modules on one side.
      const light = (from: number, to: number) => {
        for (let k = from; k < to; k++) if (k >= 0 && k < n && at(k)) return false;
        return true;
      };
      for (let j = 0; j + 7 <= n; j++) {
        let match = true;
        for (let k = 0; k < 7 && match; k++) match = at(j + k) === finder[k];
        if (match && (light(j - 4, j) || light(j + 7, j + 11))) score += 40;
      }
    }
  }
  let dark = 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (m[y][x]) dark++;
      if (x + 1 < n && y + 1 < n && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1])
        score += 3;
    }
  const total = n * n;
  score += Math.floor((Math.abs(dark * 20 - total * 10) + total - 1) / total) * 10 - 10;
  return score;
}

/**
 * The modules of a QR code for text, true where dark, row by row. mask forces a mask pattern from 0 to 7;
 * by default the one with the lowest penalty is used, as the standard asks.
 */
export function encodeQr(text: string, level: QrLevel = 'medium', mask?: number): boolean[][] {
  const bytes = utf8(text);
  let version = 1;
  for (;;) {
    if (version > 40) throw new Error('Text is too long for a QR code.');
    if (4 + (version < 10 ? 8 : 16) + bytes.length * 8 <= dataCodewords(version, level) * 8) break;
    version++;
  }
  const data = codewords(bytes, version, level);
  const size = version * 4 + 17;
  const modules = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const reserved = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set: Set = (x, y, dark) => {
    modules[y][x] = dark;
    reserved[y][x] = true;
  };
  // Finder patterns with their separators.
  for (const [cx, cy] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ]) {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        set(x, y, d !== 2 && d !== 4);
      }
  }
  // Timing patterns.
  for (let i = 8; i < size - 8; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  // Alignment patterns; the three corners hold finder patterns.
  const align = alignment(version, size);
  const last = align.length - 1;
  for (let i = 0; i < align.length; i++)
    for (let j = 0; j < align.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) set(align[j] + dx, align[i] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  // Format and version areas, filled in later.
  format(set, size, level, 0);
  if (version >= 7) versionInfo(set, size, version);

  // Data, in two-module columns zigzagging up and down from the right.
  let bit = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++)
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (reserved[y][x]) continue;
        if (bit < data.length * 8) modules[y][x] = ((data[bit >> 3] >> (7 - (bit & 7))) & 1) === 1;
        bit++;
      }
  }

  const masked = (m: number) => {
    const out = modules.map((r) => [...r]);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) if (!reserved[y][x] && maskBit(m, x, y)) out[y][x] = !out[y][x];
    format((x, y, dark) => (out[y][x] = dark), size, level, m);
    return out;
  };
  if (mask != null) return masked(mask);
  let best = masked(0);
  let lowest = penalty(best);
  for (let m = 1; m < 8; m++) {
    const candidate = masked(m);
    const score = penalty(candidate);
    if (score < lowest) {
      lowest = score;
      best = candidate;
    }
  }
  return best;
}

const styles = StyleSheet.create({ box: { overflow: 'hidden' } });
