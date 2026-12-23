// ---nihi
// title: Ticket Stub
// description: A cinema ticket with punched notches and a perforated stub that tears off with a drag, like at the door.
// category: display
// tags: ticket, movie, cinema, event, boarding pass, stub, tear, booking, letterboxd
// use: A booked movie, concert or event ticket, and checking it in.
// avoid: The ticket needs a scannable code first. Show the code plainly.
// a11y: The stub is a button that says what tearing does. The ticket is read as one block.
// motion: The stub follows the finger along the perforation, then falls away with a spin, or snaps back.
// ---

import { useId, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

/** Mixes two #RRGGBB colors, like Color.lerp. */
function mix(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t));
  return `rgb(${out.join(', ')})`;
}

const CORNER = 10;
const NOTCH = 11;

export interface TicketStubProps {
  /** The main part of the ticket. Style its text yourself: dark ink such as #2A2420 reads well on the paper. */
  body: ReactNode;
  /** What is printed on the stub, turned to read upwards. */
  stub: ReactNode;
  /** Called once, when the stub comes off. Leave it out to keep it attached. */
  onTorn?: () => void;
  /** What screen readers say about the stub. */
  tearLabel?: string;
  /** Color of the paper, as #RRGGBB. */
  color?: string;
  /** Color of the stub, as #RRGGBB. */
  stubColor?: string;
  /** Width of the stub. */
  stubWidth?: number;
  /** Height of the ticket. It grows when the body needs more. */
  height?: number;
}

/**
 * A ticket made of `body` and a `stub` that can be torn off.
 *
 * ```tsx
 * <TicketStub
 *   body={<MovieDetails movie={movie} />}
 *   stub={<Text>ROW F · 12</Text>}
 *   onTorn={() => checkIn(ticket)}
 * />
 * ```
 */
export function TicketStub({
  body,
  stub,
  onTorn,
  tearLabel = 'Tear off the stub to check in',
  color = '#F6EFE3',
  stubColor = '#E8A33D',
  stubWidth = 88,
  height = 150,
}: TicketStubProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const [torn, setTorn] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const pull = useSharedValue(0);
  const start = useSharedValue(0);
  const tornShared = useSharedValue(false);
  const canTear = onTorn != null && !torn;

  const tear = () => {
    if (torn || onTorn == null) return;
    if (theme.haptics && Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTorn(true);
    tornShared.value = true;
    pull.value = still ? 3 : withSpring(3, theme.smooth);
    onTorn();
  };

  const pan = usePanGesture({
    enabled: canTear,
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onActivate: () => {
      'worklet';
      start.value = pull.value;
    },
    onUpdate: (e) => {
      'worklet';
      pull.value = Math.max(0, start.value + e.translationX / stubWidth);
    },
    onDeactivate: (e) => {
      'worklet';
      if (pull.value > 0.45 || e.velocityX > 500) runOnJS(tear)();
      else pull.value = withSpring(0, theme.bouncy);
    },
  });

  const moving = useAnimatedStyle(() => {
    const t = pull.value;
    const off = tornShared.value;
    return {
      opacity: Math.min(1, Math.max(0, 1.6 - t / 2)),
      transform: [
        { translateX: t * stubWidth * 0.5 },
        { translateY: off ? t * t * 40 : 0 },
        { rotate: `${t * (off ? 0.5 : 0.18)}rad` },
      ],
    };
  });

  return (
    <View
      style={[styles.row, { minHeight: height }]}
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
    >
      <View accessible style={styles.body}>
        <Paper width={size.width - stubWidth} height={size.height} color={color} notches={[false, true]} />
        <View style={styles.bodyText}>{body}</View>
      </View>
      <View
        accessible
        accessibilityRole={canTear ? 'button' : undefined}
        accessibilityLabel={canTear ? tearLabel : undefined}
        accessibilityActions={canTear ? [{ name: 'activate' }] : undefined}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'activate') tear();
        }}
        style={{ width: stubWidth }}
      >
        <GestureDetector gesture={pan}>
          <Animated.View style={[styles.stub, moving]}>
            <Paper width={stubWidth} height={size.height} color={stubColor} notches={[true, false]} perforated />
            {/* Turned a quarter to the left, with the stub's height as its width. */}
            <View
              style={{
                position: 'absolute',
                width: Math.max(0, size.height - 20),
                height: stubWidth - 20,
                left: (stubWidth - (size.height - 20)) / 2,
                top: (size.height - (stubWidth - 20)) / 2,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ rotate: '-90deg' }],
              }}
            >
              {stub}
            </View>
          </Animated.View>
        </GestureDetector>
      </View>
    </View>
  );
}

/**
 * Paper with rounded corners, half-circle notches on the sides marked in
 * `notches` (left, right), and a dotted tear line on the left.
 */
function Paper({
  width: w,
  height: h,
  color,
  notches: [left, right],
  perforated = false,
}: {
  width: number;
  height: number;
  color: string;
  notches: [boolean, boolean];
  perforated?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (w <= 0 || h <= 0) return null;
  const r = CORNER;
  const n = NOTCH;
  // Clockwise from the top-left. A notched corner is cut by a hole centered on it.
  const d = [
    `M${left ? n : r},0`,
    right ? `L${w - n},0 A${n},${n} 0 0 0 ${w},${n}` : `L${w - r},0 A${r},${r} 0 0 1 ${w},${r}`,
    right ? `L${w},${h - n} A${n},${n} 0 0 0 ${w - n},${h}` : `L${w},${h - r} A${r},${r} 0 0 1 ${w - r},${h}`,
    left ? `L${n},${h} A${n},${n} 0 0 0 0,${h - n}` : `L${r},${h} A${r},${r} 0 0 1 0,${h - r}`,
    left ? `L0,${n} A${n},${n} 0 0 0 ${n},0` : `L0,${r} A${r},${r} 0 0 1 ${r},0`,
    'Z',
  ].join(' ');
  const dots: number[] = [];
  if (perforated) for (let y = n + 6; y < h - n - 4; y += 9) dots.push(y);
  return (
    <Svg width={w} height={h + 6} style={styles.paper}>
      <Defs>
        <LinearGradient id={`paper${id}`} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={w} y2={h}>
          <Stop offset={0} stopColor={mix(color, '#FFFFFF', 0.2)} />
          <Stop offset={0.5} stopColor={color} />
          <Stop offset={1} stopColor={mix(color, '#000000', 0.08)} />
        </LinearGradient>
      </Defs>
      {/* A soft shadow, like Canvas.drawShadow at elevation 4. */}
      <Path d={d} fill="#000000" opacity={0.08} transform="translate(0, 3)" />
      <Path d={d} fill="#000000" opacity={0.12} transform="translate(0, 1.5)" />
      <Path d={d} fill={`url(#paper${id})`} />
      {dots.map((y) => (
        <Circle key={y} cx={1.5} cy={y} r={1.6} fill="#000000" fillOpacity={0x55 / 255} />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignSelf: 'stretch' },
  body: { flex: 1 },
  bodyText: { flex: 1, paddingLeft: 20, paddingRight: 18, paddingVertical: 16 },
  stub: { flex: 1, transformOrigin: 'left top' },
  paper: { position: 'absolute', left: 0, top: 0 },
});
