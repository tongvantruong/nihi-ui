// ---nihi
// title: Sparkline
// description: A tiny line without axes that draws itself and marks the latest value.
// category: charts
// tags: sparkline, trend, line, mini chart, stock, inline
// use: The direction of a value next to its number, in cards and table rows.
// avoid: People need to read values. Use Spring Line Chart.
// a11y: Read as its first, lowest, highest and latest value.
// motion: Draws from left to right once, then springs between data sets.
// ---

import { useId, useState } from 'react';
import { View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { runOnJS, useAnimatedReaction } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { useSpring } from './spring_builder';

const DRAW = { mass: 1, stiffness: 50, damping: 15 };
const INSET = 5;

export interface SparklineProps {
  /** The values, oldest first. */
  values: number[];
  /** Line color. Defaults to the theme's accent. */
  color?: string;
  /** Whether to shade the area under the line. */
  fill?: boolean;
  /** Size it here, or give it a parent with a size: it fills the space it is given. */
  style?: StyleProp<ViewStyle>;
}

const text = (v: number) => v.toFixed(v === Math.round(v) ? 0 : 1);

/**
 * A line for small spaces. It fills the space it is given.
 *
 * ```tsx
 * <Sparkline values={lastWeek} style={{ width: 96, height: 32 }} />
 * ```
 */
export function Sparkline({ values, color, fill = true, style }: SparklineProps) {
  const theme = useNiHiTheme();
  const ink = color ?? theme.accent;
  const clipId = `spark-${useId().replace(/:/g, '')}`;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [t, setT] = useState(0);
  const progress = useSpring(1, { from: 0, spring: DRAW });
  useAnimatedReaction(
    () => Math.min(1, Math.max(0, progress.value)),
    (next, previous) => {
      if (next !== previous) runOnJS(setT)(next);
    },
  );

  const sorted = [...values].sort((a, b) => a - b);
  const label =
    values.length === 0
      ? 'No data'
      : `Trend from ${text(values[0])} to ${text(values[values.length - 1])}, ` +
        `lowest ${text(sorted[0])}, highest ${text(sorted[sorted.length - 1])}`;

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  const { width, height } = size;
  let chart = null;
  if (values.length >= 2 && width > 0 && height > 0) {
    const low = sorted[0];
    const high = sorted[sorted.length - 1];
    const span = high === low ? 1 : high - low;
    const step = (width - INSET * 2) / (values.length - 1);
    const at = (i: number) => ({
      x: INSET + step * i,
      y: height - INSET - ((values[i] - low) / span) * (height - INSET * 2),
    });
    const first = at(0);
    let line = `M${first.x} ${first.y}`;
    for (let i = 1; i < values.length; i++) {
      const a = at(i - 1);
      const b = at(i);
      const middle = (a.x + b.x) / 2;
      line += ` C${middle} ${a.y} ${middle} ${b.y} ${b.x} ${b.y}`;
    }
    const last = at(values.length - 1);
    chart = (
      <Svg width={width} height={height}>
        <Defs>
          <ClipPath id={clipId}>
            <Rect x={0} y={0} width={width * t} height={height} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${clipId})`}>
          {fill && <Path d={`${line} L${last.x} ${height} L${INSET} ${height} Z`} fill={ink} fillOpacity={0.1} />}
          <Path d={line} stroke={ink} strokeWidth={2} strokeLinecap="round" fill="none" />
        </G>
        {t > 0.95 && <Circle cx={last.x} cy={last.y} r={4} fill={ink} />}
      </Svg>
    );
  }

  return (
    <View
      style={[{ width: '100%', height: '100%' }, style]}
      onLayout={onLayout}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
    >
      {chart}
    </View>
  );
}
