// ---nihi
// title: Split Pane
// description: Two panes with a handle between them that you drag to share the space. Let go and it springs to the nearest stop, keeping the speed of your flick.
// category: navigation
// tags: split, pane, divider, resize, reading, passage, questions, master detail, drag handle
// use: A reading passage above its questions, a map above a list, or a document beside its notes.
// avoid: One pane is only sometimes needed. Use a bottom sheet instead.
// keys: Arrow keys = Move the handle to the previous or next stop
// a11y: The handle is a slider with the share of the first pane as its value, and screen readers can move it up and down.
// motion: The handle follows the finger, then springs to the nearest stop, or the next one in the direction of a flick.
// ---

import { useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

export interface SplitPaneProps {
  /** The top pane, or the start pane when axis is 'horizontal'. */
  first: ReactNode;
  /** The other pane. */
  second: ReactNode;
  /** 'vertical' stacks the panes; 'horizontal' puts them side by side, for tablets and landscape. */
  axis?: 'vertical' | 'horizontal';
  /** Shares of the space the first pane can settle at, between 0 and 1. */
  stops?: number[];
  /** The first pane's share at the start. */
  initial?: number;
  /** Called with the first pane's share when the handle settles. */
  onChange?: (share: number) => void;
  /** What screen readers call the handle. */
  accessibilityLabel?: string;
}

// 44 points to touch; the grip inside is thin.
const HANDLE = 44;

function neighbor(stops: number[], now: number, direction: number) {
  const i = stops.findIndex((s) => Math.abs(s - now) < 0.01);
  if (i >= 0) return stops[Math.min(stops.length - 1, Math.max(0, i + direction))];
  return direction > 0
    ? (stops.find((s) => s > now) ?? stops[stops.length - 1])
    : ([...stops].reverse().find((s) => s < now) ?? stops[0]);
}

/**
 * first and second with a draggable handle between them.
 *
 * ```tsx
 * <SplitPane first={<Passage />} second={<Questions />} />
 * ```
 */
export function SplitPane({
  first,
  second,
  axis = 'vertical',
  stops: rawStops = [0.25, 0.5, 0.75],
  initial = 0.5,
  onChange,
  accessibilityLabel = 'Resize panes',
}: SplitPaneProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const vertical = axis === 'vertical';
  const stops = [...rawStops].sort((a, b) => a - b);
  const share = useSharedValue(initial);
  const start = useSharedValue(initial);
  const extent = useSharedValue(1);
  const [settled, setSettled] = useState(initial);
  const [dragging, setDragging] = useState(false);

  const settle = (target: number, velocity = 0) => {
    share.value = still ? target : withSpring(target, { ...theme.smooth, velocity });
    setSettled(target);
    onChange?.(target);
  };
  const step = (direction: number) => {
    if (theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    settle(neighbor(stops, settled, direction));
  };
  const release = (now: number, perSecond: number) => {
    setDragging(false);
    let target: number;
    // A flick goes on to the next stop in its direction.
    if (Math.abs(perSecond) > 0.6) {
      target =
        perSecond > 0
          ? (stops.find((s) => s > now + 0.02) ?? stops[stops.length - 1])
          : ([...stops].reverse().find((s) => s < now - 0.02) ?? stops[0]);
    } else {
      target = stops.reduce((a, b) => (Math.abs(a - now) <= Math.abs(b - now) ? a : b));
    }
    settle(target, perSecond);
  };

  const low = stops[0];
  const high = stops[stops.length - 1];
  const pan = usePanGesture({
    onActivate: () => {
      'worklet';
      cancelAnimation(share);
      start.value = share.value;
      runOnJS(setDragging)(true);
    },
    onUpdate: (event) => {
      'worklet';
      let next = start.value + (vertical ? event.translationY : event.translationX) / extent.value;
      // Past the first and last stops the handle drags with resistance.
      if (next < low) next = low - (low - next) * 0.3;
      if (next > high) next = high + (next - high) * 0.3;
      share.value = next;
    },
    onDeactivate: (event) => {
      'worklet';
      runOnJS(release)(share.value, (vertical ? event.velocityY : event.velocityX) / extent.value);
    },
  });

  const firstStyle = useAnimatedStyle(() => {
    const size = extent.value * Math.min(high + 0.05, Math.max(low - 0.05, share.value));
    return vertical ? { height: size } : { width: size };
  });
  const percent = (s: number) => `${Math.round(s * 100)}%`;

  return (
    <View
      style={[styles.fill, { flexDirection: vertical ? 'column' : 'row' }]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        extent.value = Math.max(1, (vertical ? height : width) - HANDLE);
      }}
    >
      <Animated.View style={[styles.clip, firstStyle]}>{first}</Animated.View>
      <GestureDetector gesture={pan}>
        <View
          focusable
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={accessibilityLabel}
          accessibilityValue={{ text: percent(settled) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(event: AccessibilityActionEvent) =>
            step(event.nativeEvent.actionName === 'increment' ? 1 : -1)
          }
          onKeyDown={(event: { nativeEvent: { key: string } }) => {
            const key = event.nativeEvent.key;
            if (key === (vertical ? 'ArrowUp' : 'ArrowLeft')) step(-1);
            if (key === (vertical ? 'ArrowDown' : 'ArrowRight')) step(1);
          }}
          style={[
            styles.handle,
            vertical
              ? { height: HANDLE, borderTopWidth: 1, borderBottomWidth: 1 }
              : { width: HANDLE, borderLeftWidth: 1, borderRightWidth: 1 },
            {
              borderColor: theme.line,
              backgroundColor: theme.fill,
              cursor: vertical ? 'row-resize' : 'col-resize',
            } as object,
          ]}
        >
          <View
            style={[
              styles.grip,
              vertical ? { width: dragging ? 56 : 40, height: 5 } : { width: 5, height: dragging ? 56 : 40 },
              { backgroundColor: dragging ? theme.onSurface : theme.track },
            ]}
          />
        </View>
      </GestureDetector>
      <View style={[styles.clip, styles.fill]}>{second}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  clip: { overflow: 'hidden' },
  handle: { alignItems: 'center', justifyContent: 'center' },
  grip: { borderRadius: 3 },
});
