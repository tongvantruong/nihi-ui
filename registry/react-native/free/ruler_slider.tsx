// ---nihi
// title: Ruler Slider
// description: A ruler that glides under a fixed needle with real momentum and always stops on a mark.
// category: inputs
// tags: ruler, slider, weight, height, measure, scale, momentum, fitness
// use: Exact values from a long range, such as body weight or height.
// avoid: A rough value is enough. Use Elastic Slider.
// keys: Arrow Right or Up = One mark more | Arrow Left or Down = One mark less
// a11y: One adjustable control that reads the value with its unit.
// motion: Keeps rolling after a flick, then settles on the nearest mark with a haptic tick for each one passed.
// ---

import { useEffect, useRef, useState } from 'react';
import {
  I18nManager,
  Platform,
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
  type KeyDownEvent,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedReaction,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Defs, G, Line, LinearGradient, Mask, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

const GAP = 11;
const HEIGHT = 84;
const AnimatedG = Animated.createAnimatedComponent(G);

export interface RulerSliderProps {
  /** The current value. */
  value: number;
  /** Called for every mark that passes the needle. */
  onValueChange: (value: number) => void;
  /** What is measured, read by screen readers. */
  accessibilityLabel: string;
  /** First mark. Defaults to 0. */
  min?: number;
  /** Last mark. Defaults to 100. */
  max?: number;
  /** Distance between marks. Defaults to 1. */
  step?: number;
  /** Shown after the value. */
  unit?: string;
  /** How many marks lie between two numbers. Defaults to 10. */
  majorEvery?: number;
}

/**
 * Picks a value by sliding a ruler.
 *
 * ```tsx
 * <RulerSlider
 *   value={weight}
 *   min={40}
 *   max={150}
 *   step={0.5}
 *   unit="kg"
 *   accessibilityLabel="Weight"
 *   onValueChange={setWeight}
 * />
 * ```
 */
export function RulerSlider({
  value,
  onValueChange,
  accessibilityLabel,
  min = 0,
  max = 100,
  step = 1,
  unit = '',
  majorEvery = 10,
}: RulerSliderProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const rtl = I18nManager.isRTL;
  const last = Math.round((max - min) / step);
  const [width, setWidth] = useState(0);
  const [focused, setFocused] = useState(false);
  // Position under the needle, counted in marks.
  const at = useSharedValue((value - min) / step);
  const dragging = useSharedValue(false);
  // The mark the drawn window is centred on; marks are drawn around it.
  const [center, setCenter] = useState(Math.round((value - min) / step));
  const latest = useRef({ value, onValueChange });
  latest.current = { value, onValueChange };
  const direction = rtl ? 1 : -1;

  const text = (v: number) => `${v.toFixed(step === Math.round(step) ? 0 : 1)} ${unit}`.trim();

  const report = (mark: number) => {
    setCenter(mark);
    const next = min + mark * step;
    if (Math.abs(next - latest.current.value) < step / 2) return;
    if (theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    latest.current.onValueChange(next);
  };
  useAnimatedReaction(
    () => Math.min(last, Math.max(0, Math.round(at.value))),
    (mark, previous) => {
      if (mark !== previous) runOnJS(report)(mark);
    },
  );

  const glide = (mark: number, velocity = 0) => {
    const target = Math.min(last, Math.max(0, Math.round(mark)));
    at.value = still ? target : withSpring(target, { ...theme.smooth, velocity });
  };

  // Follows changes from outside, but never fights a finger.
  useEffect(() => {
    const target = (value - min) / step;
    if (!dragging.value && Math.abs(at.value - target) > 0.6) glide(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const smooth = theme.smooth;
  const pan = usePanGesture({
    activeOffsetX: [-4, 4],
    onBegin: () => {
      'worklet';
      cancelAnimation(at);
    },
    onActivate: () => {
      'worklet';
      dragging.value = true;
    },
    onUpdate: (event) => {
      'worklet';
      const out = at.value < 0 || at.value > last;
      at.value += ((direction * event.changeX) / GAP) * (out ? 0.3 : 1);
    },
    onDeactivate: (event) => {
      'worklet';
      dragging.value = false;
      const v = (direction * event.velocityX) / GAP;
      const target = Math.min(last, Math.max(0, Math.round(at.value + v * 0.25)));
      at.value = still ? target : withSpring(target, { ...smooth, velocity: v });
    },
  });

  const half = width / 2;
  const slide = useAnimatedProps(() => ({ transform: `translate(${half + direction * at.value * GAP} 0)` }));

  const reach = Math.ceil(half / GAP) + 40;
  const marks: number[] = [];
  for (let i = Math.max(0, center - reach); i <= Math.min(last, center + reach); i++) marks.push(i);

  const onKeyDown = (event: KeyDownEvent) => {
    const key = event.nativeEvent.key;
    const by = key === 'ArrowRight' || key === 'ArrowUp' ? 1 : key === 'ArrowLeft' || key === 'ArrowDown' ? -1 : 0;
    if (by === 0) return;
    event.preventDefault();
    glide(Math.round(at.value) + by);
  };

  return (
    <GestureDetector gesture={pan}>
      <View
        focusable
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: text(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event: AccessibilityActionEvent) =>
          glide(Math.round(at.value) + (event.nativeEvent.actionName === 'increment' ? 1 : -1))
        }
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={onKeyDown}
        style={styles.column}
      >
        <Text style={[styles.value, { color: theme.onSurface }]}>{text(value)}</Text>
        <View
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={[
            styles.ruler,
            {
              borderRadius: theme.radiusSmall,
              outlineWidth: focused ? 2 : 0,
              outlineColor: theme.onSurface,
              outlineOffset: -2,
              outlineStyle: 'solid',
            },
          ]}
        >
          {width > 0 && (
            <Svg width={width} height={HEIGHT}>
              <Defs>
                {/* Marks fade out toward both sides. */}
                <LinearGradient id="ruler-fade" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#fff" stopOpacity={0} />
                  <Stop offset="0.5" stopColor="#fff" stopOpacity={1} />
                  <Stop offset="1" stopColor="#fff" stopOpacity={0} />
                </LinearGradient>
                <Mask id="ruler-mask" x="0" y="0" width={width} height={HEIGHT} maskUnits="userSpaceOnUse">
                  <Rect x={0} y={0} width={width} height={HEIGHT} fill="url(#ruler-fade)" />
                </Mask>
              </Defs>
              <G mask="url(#ruler-mask)">
                <AnimatedG animatedProps={slide}>
                  {marks.map((i) => {
                    const x = i * GAP * -direction;
                    const major = i % majorEvery === 0;
                    return (
                      <G key={i}>
                        <Line
                          x1={x}
                          y1={6}
                          x2={x}
                          y2={major ? 40 : 26}
                          stroke={theme.onSurface}
                          strokeOpacity={major ? 0.8 : 0.35}
                          strokeWidth={2}
                          strokeLinecap="round"
                        />
                        {major && (
                          <SvgText x={x} y={66} fontSize={14} fill={theme.muted} textAnchor="middle">
                            {(min + i * step).toFixed(0)}
                          </SvgText>
                        )}
                      </G>
                    );
                  })}
                </AnimatedG>
              </G>
              <Line x1={half} y1={2} x2={half} y2={46} stroke={theme.accent} strokeWidth={4} strokeLinecap="round" />
            </Svg>
          )}
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: 'stretch', alignItems: 'center', outlineWidth: 0 },
  value: { fontSize: 36, lineHeight: 44, letterSpacing: -1, fontWeight: '500', fontVariant: ['tabular-nums'] },
  ruler: { alignSelf: 'stretch', height: HEIGHT, marginTop: 8, overflow: 'hidden' },
});
