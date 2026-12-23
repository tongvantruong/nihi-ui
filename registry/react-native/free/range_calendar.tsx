// ---nihi
// title: Range Calendar
// description: Drag across days to pick a range. The highlight stretches after your finger and flows from week to week.
// category: planning
// tags: calendar, date range, date picker, booking, travel, dates, month, form
// use: Bookings, holidays and reports that need a first and a last day.
// avoid: People need one date far away, such as a birthday. Use Wheel Picker.
// keys: Arrow keys = Move by a day or week | Enter = Sets the start or end
// a11y: Each day is read with its full date and whether it is in the range.
// motion: The highlight stretches after the finger and flows between weeks.
// ---

import { useEffect, useId, useRef, useState } from 'react';
import {
  I18nManager,
  PixelRatio,
  Platform,
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
  type KeyDownEvent,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { useNiHiTheme, type NiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const DAY = 86400000;

/** A first and a last day, both included. */
export interface DateRange {
  start: Date;
  end: Date;
}

/** Days since 1970. Unlike durations, this isn't thrown off by daylight saving time. */
const dayNumber = (date: Date) => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);

function dateOf(day: number): Date {
  const utc = new Date(day * DAY);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
}

const monthOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const addMonths = (month: Date, by: number) => new Date(month.getFullYear(), month.getMonth() + by, 1);
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Where a month's days are in its grid of six weeks. */
interface MonthGrid {
  /** Day numbers of the first and the last day. */
  start: number;
  end: number;
  /** Day number of the first cell, before the first day. */
  gridStart: number;
}

function gridOf(first: Date, firstDayOfWeek: number): MonthGrid {
  const start = dayNumber(first);
  const leading = (((first.getDay() - firstDayOfWeek) % 7) + 7) % 7;
  return { start, end: dayNumber(addMonths(first, 1)) - 1, gridStart: start - leading };
}

/** #RRGGBB `over` at `alpha` on top of #RRGGBB `base`, as an opaque color. */
function blend(base: string, over: string, alpha: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const mix = [0, 1, 2].map((i) => Math.round(channel(base, i) * (1 - alpha) + channel(over, i) * alpha));
  return `#${mix.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

function format(date: Date, options: Intl.DateTimeFormatOptions): string {
  try {
    return date.toLocaleDateString(undefined, options);
  } catch {
    return date.toDateString();
  }
}

/** A rectangle with fully rounded ends, as an SVG path. */
function pill(left: number, top: number, right: number, bottom: number): string {
  'worklet';
  const r = Math.min((bottom - top) / 2, (right - left) / 2);
  return (
    `M${left + r} ${top}H${right - r}A${r} ${r} 0 0 1 ${right} ${top + r}V${bottom - r}` +
    `A${r} ${r} 0 0 1 ${right - r} ${bottom}H${left + r}A${r} ${r} 0 0 1 ${left} ${bottom - r}` +
    `V${top + r}A${r} ${r} 0 0 1 ${left + r} ${top}Z`
  );
}

/** Fills the days from `a` up to `b`, which can lie between two days. */
function fill(a: number, b: number, size: number, gridStart: number, width: number, height: number): string {
  'worklet';
  const tall = Math.min(height - 4, width) * size;
  const inset = (width - Math.min(width, tall)) / 2;
  let d = '';
  for (let row = 0; row < 6; row++) {
    const rowStart = gridStart + row * 7;
    if (b <= rowStart || a >= rowStart + 7) continue;
    const top = row * height + (height - tall) / 2;
    const left = (a - rowStart) * width + inset;
    const right = (b - rowStart) * width - inset;
    if (right <= left) continue;
    // Runs past the edge where the range goes on in another week.
    d += pill(Math.max(left, -tall), top, Math.min(right, width * 7 + tall), top + tall);
  }
  return d;
}

export interface RangeCalendarProps {
  /** The picked range, or null. */
  value: DateRange | null;
  /** Called when a range is complete. A range can be a single day. */
  onValueChange: (range: DateRange) => void;
  /** Earliest day that can be picked. The time of day is ignored. */
  firstDate: Date;
  /** Latest day that can be picked. */
  lastDate: Date;
  /** Month shown first. Defaults to the month of value or firstDate. */
  initialMonth?: Date;
  /** First column of the week, where 0 is Sunday and 1 is Monday. Defaults to 0. */
  firstDayOfWeek?: number;
}

/**
 * A month in which a range of days can be picked.
 *
 * Drag from the first day to the last, or tap both. With a keyboard, the
 * arrow keys move between days, Page Up and Page Down between months, and
 * Enter picks. Names follow the device's locale.
 *
 * ```tsx
 * <RangeCalendar
 *   value={stay}
 *   firstDate={new Date()}
 *   lastDate={new Date(Date.now() + 365 * 86400000)}
 *   onValueChange={setStay}
 * />
 * ```
 */
export function RangeCalendar({
  value,
  onValueChange,
  firstDate,
  lastDate,
  initialMonth,
  firstDayOfWeek = 0,
}: RangeCalendarProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const rtl = I18nManager.isRTL;
  const first = dayNumber(firstDate);
  const last = dayNumber(lastDate);
  const valueRange: [number, number] | null = value ? [dayNumber(value.start), dayNumber(value.end)] : null;

  const [month, setMonth] = useState(() => monthOf(initialMonth ?? value?.start ?? firstDate));
  const [previous, setPrevious] = useState<Date | null>(null);
  const [slideFrom, setSlideFrom] = useState(0);
  /** The range being picked. */
  const [draft, setDraftState] = useState<[number, number] | null>(null);
  const [cursor, setCursor] = useState(() => clamp(valueRange?.[0] ?? Math.max(dayNumber(month), first), first, last));
  const [focused, setFocused] = useState(false);
  const [width, setWidth] = useState(0);

  // The ends of the highlight as day numbers, and the size of its ends from 0 to 1.
  const start = useSharedValue(valueRange?.[0] ?? 0);
  const end = useSharedValue(valueRange?.[1] ?? 0);
  const pop = useSharedValue(valueRange ? 1 : 0);
  /** Slide of the current month, from 1 (next) or -1 (previous) to 0. */
  const slide = useSharedValue(0);

  /** The first day picked, while waiting for the second. */
  const anchor = useRef<number | null>(null);
  const dragged = useRef(false);
  const latest = useRef({ draft, valueRange, month });
  latest.current = { draft, valueRange, month };

  /** Sends the highlight to a range. */
  const follow = (range: [number, number] | null) => {
    if (range == null) {
      pop.value = still ? 0 : withSpring(0, theme.snappy);
      return;
    }
    // Out of nowhere it grows in place instead of flying in.
    const fly = !still && pop.value > 0.1;
    start.value = fly ? withSpring(range[0], theme.snappy) : range[0];
    end.value = fly ? withSpring(range[1], theme.snappy) : range[1];
    pop.value = still ? 1 : withSpring(1, theme.bouncy);
  };

  const valueKey = valueRange ? `${valueRange[0]}-${valueRange[1]}` : '';
  useEffect(() => {
    if (latest.current.draft == null) follow(latest.current.valueRange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueKey]);

  const showMonth = (next: Date) => {
    const current = latest.current.month;
    if (next.getTime() === current.getTime()) return;
    const from = next > current ? 1 : -1;
    setPrevious(current);
    setMonth(next);
    setSlideFrom(from);
    latest.current.month = next;
    slide.value = from;
    slide.value = still ? 0 : withSpring(0, theme.smooth);
  };

  const turn = (months: number) => {
    const next = addMonths(month, months);
    showMonth(next);
    setCursor(clamp(dayNumber(next), first, last));
  };

  const hasPrevious = dayNumber(month) > first;
  const hasNext = dayNumber(addMonths(month, 1)) <= last;

  const setDraft = (a: number, b: number) => {
    const next: [number, number] = [Math.min(a, b), Math.max(a, b)];
    const before = latest.current.draft;
    if (before && before[0] === next[0] && before[1] === next[1]) return;
    if (theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    latest.current.draft = next;
    setDraftState(next);
    follow(next);
  };

  const finish = () => {
    const range = latest.current.draft;
    if (range == null) return;
    latest.current.draft = null;
    anchor.current = null;
    setDraftState(null);
    onValueChange({ start: dateOf(range[0]), end: dateOf(range[1]) });
    // Goes back to the old range if the parent kept it.
    requestAnimationFrame(() => {
      if (latest.current.draft == null) follow(latest.current.valueRange);
    });
  };

  /** A tap, Enter, or a screen reader's activation. */
  const pick = (day: number) => {
    setCursor(day);
    const from = anchor.current;
    if (from == null) {
      anchor.current = day;
      setDraft(day, day);
    } else {
      setDraft(from, day);
      finish();
    }
  };

  const cellWidth = width / 7;
  const rowHeight = Math.max(44, 16 * PixelRatio.getFontScale() * 1.5 + 12);
  const grid = gridOf(month, firstDayOfWeek);

  /** The day at a position in the grid, or null. */
  const dayAt = (x: number, y: number): number | null => {
    if (cellWidth <= 0) return null;
    let column = clamp(Math.floor(x / cellWidth), 0, 6);
    if (rtl) column = 6 - column;
    const row = clamp(Math.floor(y / rowHeight), 0, 5);
    const day = grid.gridStart + row * 7 + column;
    if (day < grid.start || day > grid.end || day < first || day > last) return null;
    return day;
  };

  const tap = useTapGesture({
    runOnJS: true,
    onActivate: (event) => {
      const day = dayAt(event.x, event.y);
      if (day != null) pick(day);
    },
  });
  const pan = usePanGesture({
    runOnJS: true,
    onActivate: (event) => {
      // Starts at the day that was touched, however fast the finger moves.
      dragged.current = false;
      const day = dayAt(event.x - event.translationX, event.y - event.translationY);
      if (day == null) return;
      setCursor(day);
      anchor.current = day;
      setDraft(day, day);
    },
    onUpdate: (event) => {
      const day = dayAt(event.x, event.y);
      const from = anchor.current;
      if (day == null || from == null) return;
      if (day !== from) dragged.current = true;
      setCursor(day);
      setDraft(from, day);
    },
    onDeactivate: () => {
      // Without reaching another day it counts as the first of two taps.
      if (dragged.current && latest.current.draft != null) finish();
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  const onKeyDown = (event: KeyDownEvent) => {
    const key = event.nativeEvent.key;
    const forward = rtl ? -1 : 1;
    const step =
      key === 'ArrowRight'
        ? forward
        : key === 'ArrowLeft'
          ? -forward
          : key === 'ArrowDown'
            ? 7
            : key === 'ArrowUp'
              ? -7
              : 0;
    if (step !== 0) {
      const next = clamp(cursor + step, first, last);
      setCursor(next);
      showMonth(monthOf(dateOf(next)));
      if (anchor.current != null) setDraft(anchor.current, next);
    } else if (key === 'Enter' || key === ' ') {
      pick(cursor);
    } else if (key === 'PageUp' && hasPrevious) {
      turn(-1);
    } else if (key === 'PageDown' && hasNext) {
      turn(1);
    } else if (key === 'Escape' && anchor.current != null) {
      anchor.current = null;
      latest.current.draft = null;
      setDraftState(null);
      follow(latest.current.valueRange);
    } else {
      return;
    }
    event.preventDefault();
  };

  const range = draft ?? valueRange;
  const band = blend(theme.surface, theme.accent, 0.14);
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    // 2023-01-01 was a Sunday.
    format(new Date(2023, 0, 1 + ((firstDayOfWeek + i) % 7)), { weekday: 'narrow' }),
  );
  const gridProps = { cellWidth, rowHeight, rtl, theme, band, start, end, pop, first, last, range, firstDayOfWeek };

  const currentStyle = useAnimatedStyle(() => ({
    opacity: clamp01(1 - Math.abs(slide.value)),
    transform: [{ translateX: slide.value * (rtl ? -width : width) }],
  }));
  const previousStyle = useAnimatedStyle(() => {
    const x = slide.value - slideFrom;
    return { opacity: clamp01(1 - Math.abs(x)), transform: [{ translateX: x * (rtl ? -width : width) }] };
  });

  return (
    <View>
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          style={[styles.title, { color: theme.onSurface }]}
        >
          {format(month, { month: 'long', year: 'numeric' })}
        </Text>
        <Arrow theme={theme} rtl={rtl} left onPress={hasPrevious ? () => turn(-1) : undefined} />
        <Arrow theme={theme} rtl={rtl} left={false} onPress={hasNext ? () => turn(1) : undefined} />
      </View>
      <View style={styles.weekdays} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {weekdays.map((name, i) => (
          <Text key={i} style={[styles.weekday, { color: theme.muted }]}>
            {name}
          </Text>
        ))}
      </View>
      <View
        focusable
        onKeyDown={onKeyDown}
        onFocus={(event) => setFocused(keyboardFocus(event))}
        onBlur={() => setFocused(false)}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        // Always six weeks, so months don't change the height.
        style={[styles.stage, { height: rowHeight * 6 }]}
      >
        {width > 0 && (
          <>
            {previous && (
              <Animated.View
                pointerEvents="none"
                importantForAccessibility="no-hide-descendants"
                accessibilityElementsHidden
                style={[StyleSheet.absoluteFill, previousStyle]}
              >
                <MonthDays month={previous} cursor={null} {...gridProps} />
              </Animated.View>
            )}
            <GestureDetector gesture={gesture}>
              <Animated.View style={[StyleSheet.absoluteFill, currentStyle]}>
                <MonthDays month={month} cursor={focused ? cursor : null} onPick={pick} {...gridProps} />
              </Animated.View>
            </GestureDetector>
          </>
        )}
      </View>
    </View>
  );
}

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no ring. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

/** A month arrow in the header. */
function Arrow({ theme, rtl, left, onPress }: { theme: NiHiTheme; rtl: boolean; left: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={left ? 'Previous month' : 'Next month'}
      radius={24}
      style={styles.arrow}
    >
      <Svg width={24} height={24} viewBox="0 0 24 24" style={rtl ? styles.mirror : undefined}>
        <Path
          fill={theme.onSurface}
          fillOpacity={onPress ? 1 : 0.3}
          d={left ? 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z' : 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z'}
        />
      </Svg>
    </Pressable>
  );
}

function clamp01(value: number): number {
  'worklet';
  return Math.min(1, Math.max(0, value));
}

/** One month's days over its highlight. */
function MonthDays({
  month,
  cursor,
  onPick,
  cellWidth,
  rowHeight,
  rtl,
  theme,
  band,
  start,
  end,
  pop,
  first,
  last,
  range,
  firstDayOfWeek,
}: {
  month: Date;
  /** The day with the keyboard focus ring, if any. */
  cursor: number | null;
  onPick?: (day: number) => void;
  cellWidth: number;
  rowHeight: number;
  rtl: boolean;
  theme: NiHiTheme;
  band: string;
  start: SharedValue<number>;
  end: SharedValue<number>;
  pop: SharedValue<number>;
  first: number;
  last: number;
  range: [number, number] | null;
  firstDayOfWeek: number;
}) {
  const grid = gridOf(month, firstDayOfWeek);
  const clipId = `nihi-days-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { gridStart } = grid;
  const monthStart = grid.start;
  const monthEnd = grid.end;

  // Days of the neighboring months are not drawn, so neither is their band.
  const visible = (a: number, b: number) => {
    'worklet';
    return b + 1 > monthStart && a < monthEnd + 1;
  };
  const bandProps = useAnimatedProps(() => {
    const shown = pop.value;
    const a = Math.min(start.value, end.value);
    const b = Math.max(start.value, end.value);
    if (shown <= 0.01 || !visible(a, b)) return { d: '' };
    return { d: fill(a, b + 1, Math.min(1, Math.max(0, shown)), gridStart, cellWidth, rowHeight) };
  });
  const endsProps = useAnimatedProps(() => {
    const shown = pop.value;
    const a = start.value;
    const b = end.value;
    if (shown <= 0.01 || !visible(Math.min(a, b), Math.max(a, b))) return { d: '' };
    return {
      d:
        fill(a, a + 1, shown, gridStart, cellWidth, rowHeight) + fill(b, b + 1, shown, gridStart, cellWidth, rowHeight),
    };
  });

  const rows: { from: number; to: number; row: number }[] = [];
  for (let row = 0; row < 6; row++) {
    const rowStart = gridStart + row * 7;
    const from = Math.max(rowStart, monthStart) - rowStart;
    const to = Math.min(rowStart + 7, monthEnd + 1) - rowStart;
    if (to > from) rows.push({ from, to, row });
  }

  const days: number[] = [];
  for (let day = monthStart; day <= monthEnd; day++) days.push(day);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Svg width={cellWidth * 7} height={rowHeight * 6} style={[StyleSheet.absoluteFill, rtl && styles.mirror]}>
        <Defs>
          <ClipPath id={clipId}>
            {rows.map(({ from, to, row }) => (
              <Rect
                key={row}
                x={from * cellWidth}
                y={row * rowHeight}
                width={(to - from) * cellWidth}
                height={rowHeight}
              />
            ))}
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${clipId})`}>
          <AnimatedPath fill={band} animatedProps={bandProps} />
          <AnimatedPath fill={theme.accent} animatedProps={endsProps} />
        </G>
      </Svg>
      {days.map((day) => {
        const enabled = day >= first && day <= last;
        const isEnd = range != null && (day === range[0] || day === range[1]);
        const inside = range != null && day >= range[0] && day <= range[1];
        const ring = cursor === day;
        const date = dateOf(day);
        return (
          <View
            key={day}
            accessible
            accessibilityRole="button"
            accessibilityLabel={format(date, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            accessibilityState={{ selected: inside, disabled: !enabled }}
            accessibilityActions={enabled ? [{ name: 'activate' }] : undefined}
            onAccessibilityAction={(event: AccessibilityActionEvent) => {
              if (event.nativeEvent.actionName === 'activate') onPick?.(day);
            }}
            style={[
              styles.day,
              {
                start: ((day - gridStart) % 7) * cellWidth,
                top: Math.floor((day - gridStart) / 7) * rowHeight,
                width: cellWidth,
                height: rowHeight,
              },
            ]}
          >
            {ring && (
              <View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    margin: isEnd ? 4 : 0,
                    borderRadius: theme.radiusMedium,
                    borderWidth: 2,
                    borderColor: isEnd ? theme.onAccent : theme.onSurface,
                  },
                ]}
              />
            )}
            <Text
              numberOfLines={1}
              style={[
                styles.number,
                {
                  color: isEnd ? theme.onAccent : theme.onSurface,
                  opacity: isEnd || enabled ? 1 : 0.35,
                  fontWeight: isEnd ? '600' : '400',
                },
              ]}
            >
              {date.getDate()}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, paddingStart: 14, fontSize: 18, lineHeight: 26, fontWeight: '500' },
  arrow: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  mirror: { transform: [{ scaleX: -1 }] },
  weekdays: { flexDirection: 'row', marginTop: 4, marginBottom: 4 },
  weekday: { flex: 1, textAlign: 'center', fontSize: 13, lineHeight: 19 },
  stage: { overflow: 'hidden', outlineWidth: 0 },
  day: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 16, lineHeight: 23, fontVariant: ['tabular-nums'] },
});
