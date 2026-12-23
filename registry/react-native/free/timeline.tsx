// ---nihi
// title: Timeline
// description: Events along a line that draws itself down to the current one, which gives off a soft pulse.
// category: lists
// tags: timeline, tracking, order status, history, activity, delivery, steps
// use: Delivery tracking, order history and activity logs.
// avoid: People move through the steps themselves. Use Step Indicator.
// a11y: Every event is read with its time and whether it has happened yet.
// motion: Finished events appear one after another as the line reaches them.
// ---

import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

/** A #RRGGBB or rgb(a) color with its opacity multiplied by `a`. */
function withAlpha(color: string, a: number): string {
  if (color.startsWith('#') && color.length === 7) {
    const n = parseInt(color.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }
  const parts = color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 1];
  return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${(parts[3] ?? 1) * a})`;
}

/** One event of a Timeline. */
export interface TimelineEvent {
  /** What happened. */
  title: string;
  /** When it happened or is expected. */
  time?: string;
  /** More about it. */
  text?: string;
}

export interface TimelineProps {
  /** The events, oldest first. */
  events: TimelineEvent[];
  /** The latest event that has happened. Use -1 when none has. */
  current: number;
}

/**
 * Events from first to last.
 *
 * ```tsx
 * <Timeline
 *   current={1}
 *   events={[
 *     { title: 'Packed', time: '09:12' },
 *     { title: 'On its way', time: '11:40' },
 *     { title: 'Delivered' },
 *   ]}
 * />
 * ```
 */
export function Timeline({ events, current }: TimelineProps) {
  const at = useSpring(current, { from: -1, spring: { mass: 1, stiffness: 60, damping: 16 } });
  return (
    <View style={styles.list}>
      {events.map((event, i) => (
        <Event key={i} event={event} index={i} at={at} current={current} last={i === events.length - 1} />
      ))}
    </View>
  );
}

function Event({
  event,
  index: i,
  at,
  current,
  last,
}: {
  event: TimelineEvent;
  index: number;
  at: SharedValue<number>;
  current: number;
  last: boolean;
}) {
  const theme = useNiHiTheme();
  const height = useSharedValue(0);
  const state = i < current ? 'done' : i === current ? 'latest' : 'not yet';

  const filled = useAnimatedStyle(() => {
    const below = Math.min(Math.max(at.value - i, 0), 1);
    // The rail runs from 14 under the dot to 3 above the row's end, with round caps.
    const length = Math.max(0, height.value - 26 - 3);
    return { height: below > 0 ? length * below + 3 : 0 };
  });
  const halo = useAnimatedStyle(() => {
    const r = 12 * Math.min(Math.max(at.value - i + 1, 0), 1);
    return { width: r * 2, height: r * 2, borderRadius: r, left: 13 - r, top: 12 - r };
  });
  const dot = useAnimatedStyle(() => {
    const r = 7.5 * Math.min(Math.max(at.value - i + 1, 0), 1);
    return { width: r * 2, height: r * 2, borderRadius: r, left: 13 - r, top: 12 - r };
  });
  const title = useAnimatedStyle(() => ({
    color: interpolateColor(Math.min(Math.max(at.value - i + 1, 0), 1), [0, 1], [theme.muted, theme.onSurface]),
  }));

  return (
    <View
      accessible
      accessibilityLabel={[event.title, event.time, state, event.text].filter((part) => part != null).join(', ')}
      onLayout={(e) => {
        height.value = e.nativeEvent.layout.height;
      }}
      style={[styles.event, { paddingBottom: last ? 0 : 24 }]}
    >
      <View style={styles.rail} pointerEvents="none">
        {!last && (
          <View style={[styles.track, { backgroundColor: theme.line }]}>
            <Animated.View style={[styles.fill, { backgroundColor: theme.accent }, filled]} />
          </View>
        )}
        {i === current && (
          <Animated.View style={[styles.circle, { backgroundColor: withAlpha(theme.accent, 0.2) }, halo]} />
        )}
        <View style={[styles.ring, { borderColor: theme.line }]} />
        <Animated.View style={[styles.circle, { backgroundColor: theme.accent }, dot]} />
      </View>
      <View style={styles.texts}>
        <Animated.Text style={[styles.title, title]}>{event.title}</Animated.Text>
        {event.text != null && <Text style={[styles.text, { color: theme.muted }]}>{event.text}</Text>}
      </View>
      {event.time != null && <Text style={[styles.time, { color: theme.muted }]}>{event.time}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { alignSelf: 'stretch' },
  event: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingStart: 42 },
  rail: { position: 'absolute', top: 0, bottom: 0, start: 0, width: 26 },
  track: { position: 'absolute', left: 11.5, width: 3, top: 24.5, bottom: 1.5, borderRadius: 1.5, overflow: 'hidden' },
  fill: { width: 3, borderRadius: 1.5 },
  circle: { position: 'absolute' },
  ring: { position: 'absolute', left: 5.5, top: 4.5, width: 15, height: 15, borderRadius: 7.5, borderWidth: 3 },
  texts: { flex: 1 },
  title: { fontSize: 16, lineHeight: 24, fontWeight: '500' },
  text: { fontSize: 15, lineHeight: 21 },
  time: { fontSize: 15, lineHeight: 24, fontVariant: ['tabular-nums'] },
});
