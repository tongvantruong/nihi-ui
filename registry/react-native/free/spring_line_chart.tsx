// ---nihi
// title: Spring Line Chart
// description: A line chart you scrub. The crosshair glides between points, and the lines bend into their new shape when the data changes.
// category: charts
// tags: chart, line chart, graph, analytics, crosshair, tooltip, data visualization
// use: Trends over time with up to four lines.
// avoid: Comparing a few separate amounts. Use Bar Chart.
// keys: Arrow Left or Right = Moves between points | Escape = Hides the crosshair
// a11y: One adjustable control that reads every point with all its values.
// motion: The crosshair glides, and lines bend into new data.
// ---

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  I18nManager,
  Platform,
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { useNiHiTheme, type NiHiTheme } from '../theme/nihi_theme';

/** One line of a SpringLineChart. */
export interface ChartSeries {
  /** Shown in the legend and the tooltip. */
  name: string;
  /** One value for each of the chart's labels. */
  values: number[];
  /** Line color. Defaults to the accent for the first line and a neutral color for the others. */
  color?: string;
}

export interface SpringLineChartProps {
  /** What the chart shows, read by screen readers. */
  accessibilityLabel: string;
  /** Names of the points, from left to right. At least two. */
  labels: string[];
  /** The lines. The first one is drawn on top and filled below. */
  series: ChartSeries[];
  /** Writes a value for the axis and the tooltip. */
  formatValue?: (value: number) => string;
  /** Whether the vertical axis has to contain zero. */
  includeZero?: boolean;
  /** Give it a height, or a parent with one: it fills the space it is given. */
  style?: StyleProp<ViewStyle>;
}

const FONT = 13;
const LINE = FONT * 1.4;

const defaultFormat = (value: number) => (value === Math.round(value) ? `${Math.round(value)}` : value.toFixed(1));

/** Ticks of the vertical axis, rounded to 1, 2, 2.5 or 5 times a power of ten. */
function ticksOf(series: ChartSeries[], includeZero: boolean): number[] {
  const values = series.flatMap((s) => s.values);
  let low = Math.min(...values);
  let high = Math.max(...values);
  if (includeZero) {
    low = Math.min(low, 0);
    high = Math.max(high, 0);
  }
  if (low === high) high = low + 1;
  const rough = (high - low) / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = power * ([1, 2, 2.5, 5, 10].find((m) => m * power >= rough * 0.99) ?? 10);
  const ticks: number[] = [];
  for (let i = Math.floor(low / step); i <= Math.ceil(high / step - 1e-9); i++) ticks.push(i * step);
  return ticks;
}

function resample(line: number[], count: number): number[] {
  if (line.length === count) return line;
  return Array.from({ length: count }, (_, i) => {
    const at = (i / (count - 1)) * (line.length - 1);
    const left = Math.floor(at);
    const right = Math.min(left + 1, line.length - 1);
    return line[left] + (line[right] - line[left]) * (at - left);
  });
}

/** Slopes that never let the curve rise above or dip below its points. */
function slopesOf(y: number[]): number[] {
  const steps = y.slice(1).map((v, i) => v - y[i]);
  return y.map((_, i) => {
    if (i === 0) return steps[0];
    if (i === y.length - 1) return steps[steps.length - 1];
    if (steps[i - 1] * steps[i] <= 0) return 0;
    return (2 * steps[i - 1] * steps[i]) / (steps[i - 1] + steps[i]);
  });
}

/** Height of the curve between two points. */
function heightAt(y: number[], slopes: number[], x: number): number {
  const i = Math.min(y.length - 2, Math.max(0, Math.floor(x)));
  const t = Math.min(1, Math.max(0, x - i));
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * y[i] +
    (t3 - 2 * t2 + t) * slopes[i] +
    (3 * t2 - 2 * t3) * y[i + 1] +
    (t3 - t2) * slopes[i + 1]
  );
}

/** Keyboard focus only, as on the web's :focus-visible: a tap or click shows no ring. */
function keyboardFocus(event: { nativeEvent?: unknown }): boolean {
  if (Platform.OS !== 'web') return true;
  const target = (event.nativeEvent as { target?: { matches?: (query: string) => boolean } })?.target;
  return target?.matches?.(':focus-visible') ?? true;
}

const colorOf = (series: ChartSeries[], i: number, theme: NiHiTheme) =>
  series[i].color ?? (i === 0 ? theme.accent : theme.track);

/**
 * A chart of one or more lines over the same points.
 *
 * Drag across it, hover, tap, or use the arrow keys to read values. Change
 * `series` and `labels` to show another period; the lines spring into place,
 * also when the number of points differs.
 *
 * ```tsx
 * <SpringLineChart
 *   style={{ height: 260 }}
 *   accessibilityLabel="Revenue"
 *   labels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']}
 *   series={[
 *     { name: 'This week', values: [12, 18, 15, 22, 30] },
 *     { name: 'Last week', values: [10, 11, 16, 14, 19] },
 *   ]}
 *   formatValue={(value) => `$${Math.round(value)}k`}
 * />
 * ```
 */
export function SpringLineChart({
  accessibilityLabel,
  labels,
  series,
  formatValue = defaultFormat,
  includeZero = true,
  style,
}: SpringLineChartProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const last = labels.length - 1;
  const key = JSON.stringify([labels, series.map((s) => s.values), includeZero]);
  // The key holds everything these read.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ticks = useMemo(() => ticksOf(series, includeZero), [key]);
  const to = useMemo(
    () => series.map((s) => s.values.map((v) => (v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0]))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, ticks],
  );

  // Heights from 0 at the bottom of the axis to 1 at the top.
  const lines = useRef({ from: to.map((line) => line.map(() => 0)), to });
  const morph = useSharedValue(0);
  const cursor = useSharedValue(0);
  const shown = useSharedValue(0);
  const [frame, setFrame] = useState({ morph: 0, cursor: 0, shown: 0 });
  useAnimatedReaction(
    () => ({ morph: morph.value, cursor: cursor.value, shown: shown.value }),
    (next, previous) => {
      if (next.morph !== previous?.morph || next.cursor !== previous?.cursor || next.shown !== previous?.shown) {
        runOnJS(setFrame)(next);
      }
    },
  );

  const [active, setActive] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [tickWidth, setTickWidth] = useState(0);
  const [labelWidths, setLabelWidths] = useState<number[]>([]);
  const [tooltipWidth, setTooltipWidth] = useState(0);
  const first = useRef(true);

  const heights = (t: number) =>
    lines.current.to.map((line, s) =>
      line.map((v, i) => lines.current.from[s][i] + (v - lines.current.from[s][i]) * t),
    );

  useEffect(() => {
    const spring = (target: number) => (still ? target : withSpring(target, theme.smooth));
    if (first.current) {
      first.current = false;
      morph.value = spring(1);
      return;
    }
    const before = lines.current.to;
    const now = heights(morph.value);
    if (JSON.stringify(before) === JSON.stringify(to)) {
      lines.current = { from: lines.current.from, to };
      return;
    }
    lines.current = {
      from: to.map((line, s) => (s < now.length ? resample(now[s], line.length) : line.map(() => 0))),
      to,
    };
    morph.value = 0;
    morph.value = spring(1);
    // Only new data restarts the morph.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);

  const hide = () => {
    setActive(null);
    shown.value = still ? 0 : withTiming(0, { duration: 140, easing: Easing.linear });
  };

  useEffect(() => {
    if (active != null && active > last) hide();
    // Only a shorter period hides the crosshair.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last]);

  const select = (index: number) => {
    const target = Math.min(last, Math.max(0, index));
    if (target === active) return;
    if (active == null) {
      cursor.value = target;
    } else {
      cursor.value = still ? target : withSpring(target, theme.snappy);
      if (theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    }
    shown.value = still ? 1 : withTiming(1, { duration: 140, easing: Easing.linear });
    setActive(target);
  };

  const describe = (index: number) =>
    [labels[index], ...series.map((s) => `${s.name} ${formatValue(s.values[index])}`)].join(', ');

  const tickTexts = ticks.map(formatValue);
  const measured = tickWidth > 0 && labelWidths.length === labels.length;
  const rect = {
    left: tickWidth + 12,
    top: LINE / 2,
    right: size.width - 8,
    bottom: size.height - LINE - 10,
  };
  const plotWidth = rect.right - rect.left;
  const plotHeight = rect.bottom - rect.top;
  const room = plotWidth / last;
  const widest = Math.max(0, ...labelWidths);
  const stride = room <= 0 ? labels.length : Math.max(1, Math.ceil((widest + 12) / room));
  const x = (index: number, count = last) => rect.left + (plotWidth * index) / count;
  const y = (height: number) => rect.bottom - plotHeight * height;
  const selectAt = (px: number) => {
    const fraction = (px - rect.left) / plotWidth;
    select(Math.round((I18nManager.isRTL ? 1 - fraction : fraction) * last));
  };

  const ready = measured && plotWidth >= 8 && plotHeight >= 8;
  const grid = theme.onSurface;
  const colors = series.map((_, i) => colorOf(series, i, theme));
  const cursorAt = Math.min(last, Math.max(0, frame.cursor));
  const cursorX = x(cursorAt);
  const shownIndex = Math.min(last, Math.max(0, active ?? Math.round(frame.cursor)));

  let drawing = null;
  let tooltipLeft = 0;
  if (ready) {
    const current = heights(frame.morph);
    const paths = [];
    for (let s = current.length - 1; s >= 0; s--) {
      const h = current[s];
      const count = h.length - 1;
      const slopes = slopesOf(h);
      let d = `M${x(0, count)} ${y(h[0])}`;
      for (let i = 0; i < count; i++) {
        d +=
          ` C${x(i + 1 / 3, count)} ${y(h[i] + slopes[i] / 3)}` +
          ` ${x(i + 2 / 3, count)} ${y(h[i + 1] - slopes[i + 1] / 3)}` +
          ` ${x(i + 1, count)} ${y(h[i + 1])}`;
      }
      if (s === 0) {
        paths.push(
          <Path
            key="fill"
            d={`${d} L${rect.right} ${rect.bottom} L${rect.left} ${rect.bottom} Z`}
            fill={colors[s]}
            fillOpacity={0.1}
          />,
        );
      }
      paths.push(
        <Path
          key={`line${s}`}
          d={d}
          stroke={colors[s]}
          strokeWidth={s === 0 ? 3 : 2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />,
      );
      if (frame.shown > 0) {
        const cy = y(heightAt(h, slopes, (cursorAt / last) * count));
        paths.push(
          <Circle key={`gap${s}`} cx={cursorX} cy={cy} r={8 * frame.shown} fill={theme.surface} />,
          <Circle key={`dot${s}`} cx={cursorX} cy={cy} r={5 * frame.shown} fill={colors[s]} />,
        );
      }
    }
    drawing = (
      <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
        {ticks.map((_, i) => {
          const ty = y(i / (ticks.length - 1));
          return (
            <Line
              key={i}
              x1={rect.left}
              y1={ty}
              x2={rect.right}
              y2={ty}
              stroke={grid}
              strokeOpacity={0.1}
              strokeWidth={1}
            />
          );
        })}
        {frame.shown > 0 && (
          <Line
            x1={cursorX}
            y1={rect.top}
            x2={cursorX}
            y2={rect.bottom}
            stroke={grid}
            strokeOpacity={0.35 * frame.shown}
            strokeWidth={1.5}
          />
        )}
        {paths}
      </Svg>
    );
    // Beside the crosshair, on whichever side has more room.
    const t = Math.min(1, Math.max(0, (cursorX - rect.left) / plotWidth));
    const right = cursorX + 14;
    const left = cursorX - 14 - tooltipWidth;
    const p = Math.min(1, Math.max(0, (t - 0.4) / 0.2));
    // Flutter's Curves.easeInOut: cubic(0.42, 0, 0.58, 1).
    const side = Easing.bezierFn(0.42, 0, 0.58, 1)(p);
    tooltipLeft = Math.min(Math.max(0, size.width - tooltipWidth), Math.max(0, right + (left - right) * side));
  }

  const textStyle = [styles.text, { color: theme.muted }];
  const at = active ?? last;

  return (
    <View
      style={[styles.root, style]}
      accessible
      focusable
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      // Until a point is chosen, the latest one is the most telling.
      accessibilityValue={{ text: describe(at) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e: AccessibilityActionEvent) =>
        e.nativeEvent.actionName === 'increment' ? select((active ?? -1) + 1) : select((active ?? last + 1) - 1)
      }
      onFocus={(e) => setFocused(keyboardFocus(e))}
      onBlur={() => setFocused(false)}
      onKeyDown={(e) => {
        const k = e.nativeEvent.key;
        if (k === 'ArrowRight') select((active ?? -1) + 1);
        else if (k === 'ArrowLeft') select((active ?? last + 1) - 1);
        else if (k === 'Escape' && active != null) hide();
      }}
    >
      {series.length > 1 && (
        <View style={styles.legend}>
          {series.map((s, i) => (
            <View key={s.name} style={styles.legendItem}>
              <View style={[styles.legendKey, { backgroundColor: colors[i] }]} />
              <Text style={[textStyle, styles.shrink]}>{s.name}</Text>
            </View>
          ))}
        </View>
      )}
      <View
        style={styles.plot}
        onLayout={(e: LayoutChangeEvent) =>
          setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })
        }
        pointerEvents="box-only"
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => selectAt(e.nativeEvent.locationX)}
        onResponderMove={(e) => selectAt(e.nativeEvent.locationX)}
        onPointerMove={(e) => {
          if (e.nativeEvent.pointerType === 'mouse') selectAt(e.nativeEvent.offsetX);
        }}
        onPointerLeave={(e) => {
          if (e.nativeEvent.pointerType === 'mouse') hide();
        }}
      >
        {/* Measures the axis text, as Flutter's TextPainter does. */}
        <View style={styles.measure} pointerEvents="none">
          <View onLayout={(e) => setTickWidth(e.nativeEvent.layout.width)} style={styles.measureColumn}>
            {tickTexts.map((tick, i) => (
              <Text key={i} numberOfLines={1} style={styles.text}>
                {tick}
              </Text>
            ))}
          </View>
          {labels.map((label, i) => (
            <View
              key={`${i}-${label}`}
              style={styles.measureColumn}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                setLabelWidths((old) => {
                  const next = Array.from({ length: labels.length }, (_, j) => old[j] ?? 0);
                  next[i] = w;
                  return next;
                });
              }}
            >
              <Text numberOfLines={1} style={styles.text}>
                {label}
              </Text>
            </View>
          ))}
        </View>
        {drawing}
        {ready &&
          tickTexts.map((tick, i) => (
            <Text
              key={`tick${i}`}
              numberOfLines={1}
              style={[
                textStyle,
                styles.tick,
                { right: size.width - rect.left + 12, top: y(i / (ticks.length - 1)) - LINE / 2 },
              ]}
            >
              {tick}
            </Text>
          ))}
        {ready &&
          labels.map((label, i) => {
            if (i % stride !== 0) return null;
            const w = labelWidths[i] ?? 0;
            const lx = Math.min(Math.max(0, size.width - w), Math.max(0, x(i) - w / 2));
            return (
              <Text
                key={`label${i}`}
                numberOfLines={1}
                style={[textStyle, styles.label, { left: lx, top: size.height - LINE }]}
              >
                {label}
              </Text>
            );
          })}
        {ready && (
          <View
            style={[
              styles.tooltip,
              {
                left: tooltipLeft,
                opacity: frame.shown,
                backgroundColor: theme.onSurface,
                borderRadius: theme.radiusMedium - 4,
              },
            ]}
            onLayout={(e) => setTooltipWidth(e.nativeEvent.layout.width)}
          >
            <Text style={[styles.text, { color: theme.surface, opacity: 0.75 }]}>{labels[shownIndex]}</Text>
            {series.map((s) => (
              <Text key={s.name} style={[styles.text, styles.figure, { color: theme.surface }]}>
                {series.length === 1
                  ? formatValue(s.values[shownIndex])
                  : `${s.name}  ${formatValue(s.values[shownIndex])}`}
              </Text>
            ))}
          </View>
        )}
      </View>
      {focused && (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { borderWidth: 2, borderColor: theme.onSurface, borderRadius: theme.radiusSmall },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignSelf: 'stretch', outlineWidth: 0 },
  text: { fontSize: FONT, lineHeight: LINE },
  shrink: { flexShrink: 1 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 6, paddingBottom: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  legendKey: { width: 14, height: 4, borderRadius: 2 },
  plot: { flex: 1 },
  measure: { position: 'absolute', left: 0, top: 0, opacity: 0, alignItems: 'flex-start' },
  measureColumn: { alignSelf: 'flex-start' },
  tick: { position: 'absolute', textAlign: 'right' },
  label: { position: 'absolute' },
  tooltip: { position: 'absolute', top: 0, paddingHorizontal: 12, paddingVertical: 8 },
  figure: { fontWeight: '500', fontVariant: ['tabular-nums'] },
});
