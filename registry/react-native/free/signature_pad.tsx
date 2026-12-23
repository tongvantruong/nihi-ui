// ---nihi
// title: Signature Pad
// description: Draws ink that gets thinner as the finger moves faster, with undo and clear.
// category: inputs
// tags: signature, draw, sign, ink, canvas, contract, delivery
// use: Signing for a delivery, a contract or a form.
// avoid: The signature is only decoration. A checkbox is easier for everyone.
// a11y: Drawing can't be done with a screen reader, so offer typing a name as well.
// motion: Ink width follows the speed of the finger.
// ---

import { useRef, useState, useSyncExternalStore, type ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Svg, { Circle, Path } from 'react-native-svg';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { SpringIconButton } from './spring_icon_button';

/** A point from 0 to 1 of the pad's width, on both axes. */
export interface SignaturePoint {
  x: number;
  y: number;
}

/**
 * Holds the strokes of a SignaturePad.
 *
 * Points are stored from 0 to 1 of the pad's width, so a signature can be
 * redrawn at any size.
 */
export class SignatureController {
  private list: SignaturePoint[][] = [];
  private listeners = new Set<() => void>();

  /** The finished and current strokes. Replaced, never changed, on every edit. */
  get strokes(): readonly (readonly SignaturePoint[])[] {
    return this.list;
  }

  /** Whether nothing was drawn. */
  get isEmpty(): boolean {
    return this.list.length === 0;
  }

  /** Calls `listener` after every change, until the returned function is called. */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Removes the last stroke. */
  undo = () => {
    if (this.list.length === 0) return;
    this.set(this.list.slice(0, -1));
  };

  /** Removes everything. */
  clear = () => this.set([]);

  /** @internal Starts a stroke. */
  begin(point: SignaturePoint) {
    this.set([...this.list, [point]]);
  }

  /** @internal Adds a point to the current stroke. */
  extend(point: SignaturePoint) {
    const last = this.list[this.list.length - 1];
    if (last == null) return;
    this.set([...this.list.slice(0, -1), [...last, point]]);
  }

  private set(next: SignaturePoint[][]) {
    this.list = next;
    this.listeners.forEach((listener) => listener());
  }
}

/** A controller that lives as long as the component that calls it. */
export function useSignatureController(): SignatureController {
  const [controller] = useState(() => new SignatureController());
  return controller;
}

const glyph =
  (d: string): NiHiIcon =>
  ({ color, size }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d={d} />
    </Svg>
  );

const Undo = glyph(
  'M12.5 8c-2.65 0-5.05.99-6.9 2.6L3.71 8.71C3.08 8.08 2 8.52 2 9.41V15c0 .55.45 1 1 1h5.59c.89 0 1.34-1.08.71-1.71l-1.91-1.91c1.39-1.16 3.16-1.88 5.12-1.88 3.16 0 5.89 1.84 7.19 4.5.27.56.91.84 1.5.64.71-.23 1.07-1.04.75-1.72C20.23 10.42 16.65 8 12.5 8z',
);
const Close = glyph(
  'M18.3 5.71a.996.996 0 0 0-1.41 0L12 10.59 7.11 5.7A.996.996 0 1 0 5.7 7.11L10.59 12 5.7 16.89a.996.996 0 1 0 1.41 1.41L12 13.41l4.89 4.89a.996.996 0 1 0 1.41-1.41L13.41 12l4.89-4.89c.38-.38.38-1.02 0-1.4z',
);

export interface SignaturePadProps {
  /** Holds what was drawn. Create it with useSignatureController(). */
  controller: SignatureController;
  /** Height of the pad. Defaults to 190. */
  height?: number;
  /** Shown while the pad is empty. Defaults to "Sign here". */
  hint?: string;
}

/**
 * An area to sign in.
 *
 * ```tsx
 * const signature = useSignatureController();
 * <SignaturePad controller={signature} />
 * ```
 */
export function SignaturePad({ controller, height = 190, hint = 'Sign here' }: SignaturePadProps) {
  const theme = useNiHiTheme();
  const strokes = useSyncExternalStore(controller.subscribe, () => controller.strokes);
  const [width, setWidth] = useState(0);
  const size = useRef(1);
  size.current = Math.max(1, width);
  const empty = strokes.length === 0;

  // Claims the finger at once, so a page never scrolls away under a signature.
  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 0,
    onBegin: (event) => controller.begin({ x: event.x / size.current, y: event.y / size.current }),
    onUpdate: (event) => controller.extend({ x: event.x / size.current, y: event.y / size.current }),
  });

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[
        styles.pad,
        { height, backgroundColor: theme.surface, borderRadius: theme.radiusMedium, borderColor: theme.line },
      ]}
    >
      <View style={[styles.baseline, { backgroundColor: theme.line }]} />
      {empty && (
        <Text numberOfLines={1} style={[styles.hint, { color: theme.muted }]}>
          {hint}
        </Text>
      )}
      <GestureDetector gesture={pan}>
        <View
          accessible
          accessibilityLabel={hint}
          accessibilityValue={{ text: empty ? 'Empty' : 'Signed' }}
          style={StyleSheet.absoluteFill}
        >
          <Ink strokes={strokes} width={width} height={height} color={theme.onSurface} />
        </View>
      </GestureDetector>
      {!empty && (
        <View style={styles.buttons}>
          <SpringIconButton icon={Undo} accessibilityLabel="Undo stroke" filled={false} onPress={controller.undo} />
          <SpringIconButton
            icon={Close}
            accessibilityLabel="Clear signature"
            filled={false}
            onPress={controller.clear}
          />
        </View>
      )}
    </View>
  );
}

/** The strokes, each segment as wide as the finger was slow. */
function Ink({
  strokes,
  width,
  height,
  color,
}: {
  strokes: readonly (readonly SignaturePoint[])[];
  width: number;
  height: number;
  color: string;
}) {
  const parts: ReactElement[] = [];
  strokes.forEach((stroke, s) => {
    const points = stroke.map((p) => ({ x: p.x * width, y: p.y * width }));
    const first = points[0];
    if (first == null) return;
    if (points.length === 1) {
      parts.push(<Circle key={`${s}`} cx={first.x} cy={first.y} r={2.2} fill={color} />);
      return;
    }
    let w = 3.4;
    let from = first;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      const speed = Math.hypot(b.x - a.x, b.y - a.y);
      w += (Math.min(4.6, Math.max(1.5, 5.2 - speed * 0.16)) - w) * 0.3;
      // Curves through the midpoints keep the line smooth.
      const to = i === points.length - 1 ? b : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      parts.push(
        <Path
          key={`${s}-${i}`}
          d={`M${from.x} ${from.y}Q${a.x} ${a.y} ${to.x} ${to.y}`}
          stroke={color}
          strokeWidth={w}
          strokeLinecap="round"
          fill="none"
        />,
      );
      from = to;
    }
  });
  return (
    <Svg width={width} height={height} pointerEvents="none">
      {parts}
    </Svg>
  );
}

const styles = StyleSheet.create({
  pad: { alignSelf: 'stretch', borderWidth: 1, overflow: 'hidden' },
  baseline: { position: 'absolute', left: 24, right: 24, bottom: 48, height: 1.5 },
  hint: { position: 'absolute', left: 24, right: 110, bottom: 14, fontSize: 15, lineHeight: 22 },
  buttons: { position: 'absolute', right: 4, bottom: 0, flexDirection: 'row' },
});
