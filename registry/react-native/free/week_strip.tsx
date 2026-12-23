// ---nihi
// title: Week Strip
// description: A swipeable row of days, a week at a time, with a pill that springs to the picked day and dots on busy days.
// category: selection
// tags: date, day, week, calendar, picker, schedule, strip, booking
// use: Picking a day close to today, such as a booking, a workout or a departure.
// avoid: The date can be months away. A full calendar gets there faster.
// keys: Tab = Moves between days, Enter or Space = Picks the day
// a11y: Every day reads its full weekday and date, and whether it is selected or has events.
// motion: The pill slides between days with a bouncy spring, and the strip pages by week. Reduced motion moves both at once.
// ---

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type ListRenderItem,
} from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

/** Mon to Sun. */
export const WEEKDAY_SHORT_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Monday to Sunday. */
export const WEEKDAY_LONG_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export interface WeekStripProps {
  /** The picked day. Only its date counts. */
  selected: Date;
  /** Called with the day the user taps. Leave it out to make the strip read-only. */
  onValueChange?: (day: Date) => void;
  /** The weekday each row starts on, from 1 (Monday) to 7 (Sunday). Defaults to 1. */
  firstDayOfWeek?: number;
  /** The day marked as today. Defaults to now. */
  today?: Date;
  /** Whether a day gets a dot under its number. */
  hasEvents?: (day: Date) => boolean;
  /** Short labels shown above the numbers, Monday first. Defaults to English: Mon, Tue and so on. */
  weekdayLabels?: string[];
  /** Full names read by screen readers, Monday first. Defaults to English. */
  weekdayNames?: string[];
  /** Height of the strip. Defaults to 76. */
  height?: number;
}

/** Weeks reachable on each side of the first selected day. */
const SPAN = 520;
const PAGES = Array.from({ length: SPAN * 2 + 1 }, (_, i) => i - SPAN);

const dateOnly = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const same = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
/** 1 for Monday to 7 for Sunday, like Dart's DateTime.weekday. */
const weekday = (d: Date) => ((d.getDay() + 6) % 7) + 1;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/**
 * A strip of seven days that swipes a week at a time.
 *
 * ```tsx
 * <WeekStrip
 *   selected={departure}
 *   onValueChange={setDeparture}
 *   hasEvents={(day) => openSpots.has(day.toDateString())}
 * />
 * ```
 */
export function WeekStrip({
  selected,
  onValueChange,
  firstDayOfWeek = 1,
  today,
  hasEvents,
  weekdayLabels = WEEKDAY_SHORT_NAMES,
  weekdayNames = WEEKDAY_LONG_NAMES,
  height: minHeight = 76,
}: WeekStripProps) {
  const still = useReducedMotion();
  // Grows with large text, so the labels never get cut off.
  const { fontScale } = useWindowDimensions();
  const height = Math.max(minHeight, fontScale * (12 * 1.3 + 18 * 1.2) + 25);
  const [width, setWidth] = useState(0);
  const list = useRef<FlatList<number>>(null);
  const page = useRef(SPAN);

  const weekStart = useCallback(
    (day: Date) => addDays(dateOnly(day), -((weekday(day) - firstDayOfWeek + 7) % 7)),
    [firstDayOfWeek],
  );
  // Pages are counted from the week of the first selected day.
  const [anchor] = useState(() => weekStart(selected));
  const pageOf = (day: Date) => SPAN + Math.round((weekStart(day).getTime() - anchor.getTime()) / 864e5 / 7);
  const target = pageOf(selected);

  useEffect(() => {
    if (width === 0 || target === page.current) return;
    page.current = target;
    list.current?.scrollToIndex({ index: target, animated: !still });
  }, [target, width, still]);

  const now = useMemo(() => dateOnly(today ?? new Date()), [today]);

  const renderItem: ListRenderItem<number> = ({ item }) => (
    <Week
      start={addDays(anchor, item * 7)}
      width={width}
      height={height}
      selected={selected}
      today={now}
      hasEvents={hasEvents}
      labels={weekdayLabels}
      names={weekdayNames}
      onValueChange={onValueChange}
    />
  );

  return (
    <View style={{ height }} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <FlatList
          ref={list}
          data={PAGES}
          keyExtractor={String}
          renderItem={renderItem}
          extraData={[selected, now, hasEvents, onValueChange, weekdayLabels, weekdayNames]}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={target}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          onMomentumScrollEnd={(e) => {
            page.current = Math.round(e.nativeEvent.contentOffset.x / width);
          }}
          initialNumToRender={1}
          windowSize={3}
        />
      )}
    </View>
  );
}

function Week({
  start,
  width,
  height,
  selected,
  today,
  hasEvents,
  labels,
  names,
  onValueChange,
}: {
  start: Date;
  width: number;
  height: number;
  selected: Date;
  today: Date;
  hasEvents?: (day: Date) => boolean;
  labels: string[];
  names: string[];
  onValueChange?: (day: Date) => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const index = days.findIndex((d) => same(d, selected));
  const cell = width / 7;
  return (
    <View style={{ width, height }}>
      {index >= 0 && <Pill index={index} cell={cell} />}
      <View style={styles.row}>
        {days.map((day, i) => (
          <Day
            key={i}
            day={day}
            label={labels[weekday(day) - 1]}
            name={names[weekday(day) - 1]}
            selected={i === index}
            today={same(day, today)}
            dot={hasEvents?.(day) ?? false}
            onPress={onValueChange ? () => onValueChange(day) : undefined}
          />
        ))}
      </View>
    </View>
  );
}

function Pill({ index, cell }: { index: number; cell: number }) {
  const theme = useNiHiTheme();
  const t = useSpring(index, { spring: theme.bouncy });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: t.value * cell }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.pill, { width: cell - 6, backgroundColor: theme.accent, borderRadius: theme.radiusMedium }, style]}
    />
  );
}

function Day({
  day,
  label,
  name,
  selected,
  today,
  dot,
  onPress,
}: {
  day: Date;
  label: string;
  name: string;
  selected: boolean;
  today: boolean;
  dot: boolean;
  onPress?: () => void;
}) {
  const theme = useNiHiTheme();
  const ink = selected ? theme.onAccent : theme.onSurface;
  const soft = selected ? theme.onAccent : theme.muted;
  const accessibilityLabel = [`${name} ${day.getDate()}`, today && 'today', dot && 'has events']
    .filter(Boolean)
    .join(', ');
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      haptics
      scale={0.92}
      style={styles.day}
    >
      <View style={styles.dayInner}>
        <Text style={[styles.label, { color: soft }]} numberOfLines={1} adjustsFontSizeToFit>
          {label}
        </Text>
        <Text
          style={[
            styles.number,
            {
              color: ink,
              fontWeight: today || selected ? '700' : '500',
              textDecorationLine: today && !selected ? 'underline' : 'none',
            },
          ]}
        >
          {day.getDate()}
        </Text>
        <View style={[styles.dot, { backgroundColor: soft, opacity: dot ? 1 : 0 }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  pill: { position: 'absolute', left: 3, top: 0, bottom: 0 },
  day: { flex: 1 },
  dayInner: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  label: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  number: { fontSize: 18, lineHeight: 22, fontVariant: ['tabular-nums'] },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
});
