// ---nihi
// title: Range Slider
// description: Two handles on one track that push each other along, with an optional histogram behind them.
// category: inputs
// tags: range, slider, price filter, min max, histogram, filter
// use: Filtering by a span, such as price or departure time.
// avoid: Only one end matters. Use Elastic Slider.
// keys: Tab = Moves between the handles | Arrow keys = Moves the focused handle by 1%
// a11y: Each handle is its own slider with its own name and value.
// motion: A touched handle grows, and the bars inside the range fill with color.
// ---

import { useRef, useState } from 'react';
import { I18nManager, StyleSheet, View, type AccessibilityActionEvent, type KeyDownEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { G, Path, Rect } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

const HANDLE = 48;

/** A span between a lower and an upper value. */
export interface RangeValues {
  start: number;
  end: number;
}

export interface SpringRangeSliderProps {
  /** The current range. */
  values: RangeValues;
  /** Called while a handle moves. */
  onValueChange: (values: RangeValues) => void;
  /** Value at the start of the track. Defaults to 0. */
  min?: number;
  /** Value at the end of the track. Defaults to 1. */
  max?: number;
  /** Relative amounts from min to max, drawn as bars above the track. */
  histogram?: number[];
  /** Turns a value into text for screen readers. Defaults to a percentage. */
  formatValue?: (value: number) => string;
  /** Name of the lower handle. Defaults to "From". */
  startLabel?: string;
  /** Name of the upper handle. Defaults to "To". */
  endLabel?: string;
}

/**
 * A slider with a lower and an upper handle.
 *
 * ```tsx
 * <SpringRangeSlider
 *   values={{ start: minPrice, end: maxPrice }}
 *   max={500}
 *   formatValue={(value) => `€${Math.round(value)}`}
 *   onValueChange={({ start, end }) => setPrices(start, end)}
 * />
 * ```
 */
export function SpringRangeSlider({
  values,
  onValueChange,
  min = 0,
  max = 1,
  histogram,
  formatValue,
  startLabel = 'From',
  endLabel = 'To',
}: SpringRangeSliderProps) {
  const theme = useNiHiTheme();
  const rtl = I18nManager.isRTL;
  const [total, setTotal] = useState(0);
  const span = max - min;
  const width = Math.max(1, total - HANDLE);
  const unit = (value: number) => (value - min) / span;
  const height = histogram == null ? HANDLE : HANDLE + 64;
  // The newest values, for gestures that started on an older render.
  const latest = useRef(values);
  latest.current = values;

  const move = (handle: number, value: number) => {
    const v = Math.min(max, Math.max(min, value));
    const { start, end } = latest.current;
    const next = handle === 0 ? { start: v, end: v > end ? v : end } : { start: v < start ? v : start, end: v };
    if (next.start !== start || next.end !== end) {
      latest.current = next;
      onValueChange(next);
    }
  };

  const text = (v: number) => formatValue?.(v) ?? `${Math.round(((v - min) / span) * 100)}%`;

  return (
    <View style={[styles.stage, { height }]} onLayout={(event) => setTotal(event.nativeEvent.layout.width)}>
      {total > 0 && (
        <Track
          size={{ width: total, height }}
          start={unit(values.start)}
          end={unit(values.end)}
          bars={histogram}
          rtl={rtl}
        />
      )}
      {[values.start, values.end].map((value, i) => (
        <Handle
          key={i}
          offset={width * unit(value)}
          rtl={rtl}
          label={i === 0 ? startLabel : endLabel}
          valueText={text(value)}
          onNudge={(by) => move(i, (i === 0 ? latest.current.start : latest.current.end) + (by * span) / 100)}
          onDrag={(dx) =>
            move(i, (i === 0 ? latest.current.start : latest.current.end) + ((rtl ? -dx : dx) / width) * span)
          }
          theme={theme}
        />
      ))}
    </View>
  );
}

function Handle({
  offset,
  rtl,
  label,
  valueText,
  onNudge,
  onDrag,
  theme,
}: {
  offset: number;
  rtl: boolean;
  label: string;
  valueText: string;
  onNudge: (by: number) => void;
  onDrag: (dx: number) => void;
  theme: ReturnType<typeof useNiHiTheme>;
}) {
  const [dragged, setDragged] = useState(false);
  const [focused, setFocused] = useState(false);
  const scale = useSpring(dragged ? 1.25 : 1, { spring: theme.bouncy });
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const drag = useRef(onDrag);
  drag.current = onDrag;

  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 0,
    onBegin: () => setDragged(true),
    onUpdate: (event) => drag.current(event.changeX),
    onFinalize: () => setDragged(false),
  });

  const onKeyDown = (event: KeyDownEvent) => {
    const forward = rtl ? -1 : 1;
    const by = { ArrowRight: forward, ArrowLeft: -forward, ArrowUp: 1, ArrowDown: -1 }[event.nativeEvent.key] ?? 0;
    if (by === 0) return;
    event.preventDefault();
    onNudge(by);
  };

  return (
    <GestureDetector gesture={pan}>
      <View
        focusable
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: valueText }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event: AccessibilityActionEvent) =>
          onNudge(event.nativeEvent.actionName === 'increment' ? 1 : -1)
        }
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={onKeyDown}
        style={[styles.handle, { [rtl ? 'right' : 'left']: offset }]}
      >
        <Animated.View
          style={[
            styles.thumb,
            {
              backgroundColor: theme.thumb,
              borderColor: focused ? theme.onSurface : theme.accent,
              borderWidth: focused ? 4 : 3,
              boxShadow: `0px 2px 6px ${theme.shadow}`,
            },
            grow,
          ]}
        />
      </View>
    </GestureDetector>
  );
}

/** The track, the filled span and the histogram bars, drawn like the Flutter painter. */
function Track({
  size,
  start,
  end,
  bars,
  rtl,
}: {
  size: { width: number; height: number };
  start: number;
  end: number;
  bars?: number[];
  rtl: boolean;
}) {
  const theme = useNiHiTheme();
  const inset = 24;
  const width = size.width - inset * 2;
  const y = size.height - 24;
  const top = bars && bars.length > 0 ? Math.max(...bars) : 0;
  const slot = bars ? width / bars.length : 0;
  return (
    <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <G transform={rtl ? `translate(${size.width} 0) scale(-1 1)` : undefined}>
        <Rect x={inset} y={y - 3} width={width} height={6} rx={3} fill={theme.fill} />
        <Rect x={inset + width * start} y={y - 3} width={width * (end - start)} height={6} rx={3} fill={theme.accent} />
        {bars?.map((bar, i) => {
          const middle = (i + 0.5) / bars.length;
          const inside = middle >= start && middle <= end;
          const h = top === 0 ? 0 : (bar / top) * (y - 16);
          const x = inset + slot * i + 1;
          const w = slot - 2;
          const b = y - 12;
          const r = Math.min(3, h, w / 2);
          return (
            <Path
              key={i}
              d={`M${x} ${b}V${b - h + r}Q${x} ${b - h} ${x + r} ${b - h}H${x + w - r}Q${x + w} ${b - h} ${x + w} ${b - h + r}V${b}Z`}
              fill={inside ? theme.accent : theme.onSurface}
              fillOpacity={inside ? 0.55 : 0.12}
            />
          );
        })}
      </G>
    </Svg>
  );
}

const styles = StyleSheet.create({
  stage: { alignSelf: 'stretch' },
  handle: {
    position: 'absolute',
    bottom: 0,
    width: HANDLE,
    height: HANDLE,
    alignItems: 'center',
    justifyContent: 'center',
    outlineWidth: 0,
  },
  thumb: { width: 26, height: 26, borderRadius: 13 },
});
