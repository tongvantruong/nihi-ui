// ---nihi
// title: Morph Select
// description: A select field that grows into its own list of options, keeping the chosen one under your finger.
// category: inputs
// tags: select, dropdown, picker, menu, combobox, form, spring
// use: Choosing one of about three to ten options in a form.
// avoid: There are two options, use Spring Tabs, or very many, use Autocomplete Field.
// keys: Enter or Space = Opens the list | Arrow keys = Move between options | Escape = Closes
// a11y: Announced as a button with its current value.
// motion: The field itself grows into the list and keeps the chosen option in place.
// ---

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Modal,
  Platform,
  Pressable as NativePressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type KeyDownEvent,
  type ViewInstance,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  interpolateColor,
  runOnJS,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme, type NiHiTheme } from '../theme/nihi_theme';

/** Height shared by the field and each row, so they line up exactly. */
const ROW = 48;
const PADDING = 6;

/** A #RRGGBB color at an opacity, as rgba(). Other colors are returned as they are. */
function faded(color: string, alpha: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  const n = parseInt(color.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** One choice in a MorphSelect. */
export interface MorphSelectOption<T> {
  /** Passed to onValueChange. */
  value: T;
  /** Shown in the field and in the list. */
  label: string;
}

export interface MorphSelectProps<T> {
  /** The selected value, or null when nothing is selected yet. */
  value: T | null;
  /** The choices, in order. */
  options: MorphSelectOption<T>[];
  /** Called with the chosen value. Leave it out to disable the select. */
  onValueChange?: (value: T) => void;
  /** What is being chosen, read by screen readers. */
  accessibilityLabel: string;
  /** Shown while value matches no option. Defaults to "Select". */
  placeholder?: string;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A select field that transforms into its list of options.
 *
 * It is controlled: update `value` when `onValueChange` is called. In the
 * open list, arrow keys, Home, End, Enter, Escape and typing a label all work.
 *
 * ```tsx
 * <MorphSelect
 *   value={city}
 *   accessibilityLabel="City"
 *   options={[
 *     { value: 'par', label: 'Paris' },
 *     { value: 'tyo', label: 'Tokyo' },
 *   ]}
 *   onValueChange={setCity}
 * />
 * ```
 */
export function MorphSelect<T>({
  value,
  options,
  onValueChange,
  accessibilityLabel,
  placeholder = 'Select',
}: MorphSelectProps<T>) {
  const theme = useNiHiTheme();
  const field = useRef<ViewInstance>(null);
  const [open, setOpen] = useState<Rect | null>(null);
  const enabled = onValueChange != null;
  const selected = options.findIndex((option) => option.value === value);
  const label = selected < 0 ? placeholder : options[selected]!.label;

  const show = () => {
    if (open || !enabled) return;
    field.current?.measureInWindow((x, y, width, height) => setOpen({ x, y, width, height }));
  };

  return (
    <>
      <View ref={field} style={[styles.fieldBox, { opacity: open ? 0 : enabled ? 1 : 0.4 }]} collapsable={false}>
        <NativePressable
          onPress={show}
          disabled={!enabled}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityValue={{ text: label }}
          accessibilityState={{ expanded: open != null, disabled: !enabled }}
          style={({ pressed }) => [
            styles.field,
            { backgroundColor: pressed ? theme.fill : theme.surface, borderRadius: theme.radiusMedium },
          ]}
        >
          <View
            pointerEvents="none"
            style={[styles.outline, { borderColor: theme.track, borderRadius: theme.radiusMedium }]}
          />
          <Row label={label} color={selected < 0 ? theme.muted : theme.onSurface}>
            <Svg width={20} height={20} viewBox="0 0 24 24">
              <Path
                fill={theme.muted}
                d="M12 5.83 15.17 9l1.41-1.41L12 3 7.41 7.59 8.83 9 12 5.83zm0 12.34L8.83 15l-1.41 1.41L12 21l4.59-4.59L15.17 15 12 18.17z"
              />
            </Svg>
          </Row>
        </NativePressable>
      </View>
      {open && (
        <SelectList
          field={open}
          labels={options.map((option) => option.label)}
          selected={selected}
          accessibilityLabel={accessibilityLabel}
          theme={theme}
          onChoose={(index) => {
            // Applied before the list collapses, so it lands on the new label.
            if (index !== selected) onValueChange?.(options[index]!.value);
          }}
          onClosed={() => setOpen(null)}
        />
      )}
    </>
  );
}

function Row({ label, color, children }: { label: string; color: string; children?: ReactNode }) {
  return (
    <View style={styles.row}>
      <Text numberOfLines={1} style={[styles.label, { color }]}>
        {label}
      </Text>
      {children}
    </View>
  );
}

function SelectList({
  field,
  labels,
  selected,
  accessibilityLabel,
  theme,
  onChoose,
  onClosed,
}: {
  field: Rect;
  labels: string[];
  selected: number;
  accessibilityLabel: string;
  theme: NiHiTheme;
  onChoose: (index: number) => void;
  onClosed: () => void;
}) {
  const still = useReducedMotion();
  const screen = useWindowDimensions();
  const [active, setActiveState] = useState(Math.max(0, selected));
  const activeRef = useRef(active);
  const anchor = useSharedValue(active);
  const highlight = useSharedValue(active);
  const t = useSharedValue(0);
  const closing = useRef(false);
  const typed = useRef({ text: '', at: 0 });
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const keys = useRef<ViewInstance>(null);

  // Starts with the chosen row on top of the field, then moves on screen.
  const area = { top: 8, bottom: screen.height - 8 };
  const content = labels.length * ROW + PADDING * 2;
  const height = Math.min(content, Math.max(ROW, area.bottom - area.top));
  const wanted = field.y - PADDING - active * ROW;
  const top = Math.min(Math.max(wanted, area.top), Math.max(area.top, area.bottom - height));
  const list = { x: field.x, y: top, width: field.width, height };
  const initialScroll = Math.min(Math.max(top - wanted, 0), content - height);
  const scroll = useSharedValue(initialScroll);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.value = event.contentOffset.y;
  });

  useEffect(() => {
    t.value = still ? 1 : withSpring(1, theme.smooth);
    if (initialScroll > 0) scrollRef.current?.scrollTo({ y: initialScroll, animated: false });
    keys.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = (index: number | null) => {
    if (closing.current) return;
    closing.current = true;
    if (index != null) {
      if (theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
      anchor.value = index;
      onChoose(index);
    }
    if (still) {
      onClosed();
      return;
    }
    t.value = withSpring(0, theme.snappy, (done) => {
      if (done) runOnJS(onClosed)();
    });
  };

  const setActive = (index: number, reveal = true) => {
    if (index === activeRef.current) return;
    activeRef.current = index;
    setActiveState(index);
    highlight.value = still ? index : withSpring(index, theme.snappy);
    if (!reveal) return;
    const rowTop = PADDING + index * ROW;
    const visible = list.height - PADDING;
    if (rowTop < scroll.value) scrollRef.current?.scrollTo({ y: Math.max(0, rowTop - PADDING), animated: false });
    else if (rowTop + ROW > scroll.value + visible)
      scrollRef.current?.scrollTo({ y: rowTop + ROW - visible, animated: false });
  };

  const onKeyDown = (event: KeyDownEvent) => {
    const key = event.nativeEvent.key;
    const last = labels.length - 1;
    const now = activeRef.current;
    const typingEnded = Date.now() - typed.current.at > 800;
    if (key === 'ArrowDown') setActive(Math.min(last, now + 1));
    else if (key === 'ArrowUp') setActive(Math.max(0, now - 1));
    else if (key === 'Home') setActive(0);
    else if (key === 'End') setActive(last);
    else if (key === 'Enter') close(now);
    else if (key === 'Escape') close(null);
    else if (key === ' ' && (typed.current.text === '' || typingEnded)) close(now);
    else if (key.length === 1 && (key.trim() !== '' || typed.current.text !== '')) {
      typed.current = {
        text: typingEnded ? key.toLowerCase() : typed.current.text + key.toLowerCase(),
        at: Date.now(),
      };
      const match = labels.findIndex((label) => label.toLowerCase().startsWith(typed.current.text));
      if (match >= 0) setActive(match);
    } else return;
    event.preventDefault();
  };

  const radius = theme.radiusMedium;
  const box = useAnimatedStyle(() => {
    const v = t.value;
    return {
      left: field.x + (list.x - field.x) * v,
      top: field.y + (list.y - field.y) * v,
      width: field.width + (list.width - field.width) * v,
      height: Math.max(ROW / 2, field.height + (list.height - field.height) * v),
    };
  });
  const outline = useAnimatedStyle(() => ({
    borderColor: interpolateColor(Math.min(1, Math.max(0, t.value)), [0, 1], [theme.track, faded(theme.track, 0.3)]),
  }));
  const shadow = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, t.value)) }));
  const slide = useAnimatedStyle(() => {
    const v = t.value;
    const rectTop = field.y + (list.y - field.y) * v;
    // Slides the rows so the anchor starts exactly on the field's label.
    const anchorTop = list.y + PADDING + anchor.value * ROW - scroll.value;
    const shift = (field.y - anchorTop) * (1 - v);
    return { transform: [{ translateY: list.y + shift - rectTop }] };
  });
  const marker = useAnimatedStyle(() => ({ transform: [{ translateY: highlight.value * ROW }] }));
  const boxPosition = useAnimatedStyle(() => {
    const v = t.value;
    return {
      left: field.x + (list.x - field.x) * v,
      top: field.y + (list.y - field.y) * v,
      width: field.width + (list.width - field.width) * v,
      height: Math.max(ROW / 2, field.height + (list.height - field.height) * v),
    };
  });

  return (
    <Modal transparent visible animationType="none" onRequestClose={() => close(null)} statusBarTranslucent>
      <NativePressable
        style={StyleSheet.absoluteFill}
        onPress={() => close(null)}
        accessibilityLabel="Dismiss"
        accessibilityRole="button"
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shadow,
          { borderRadius: radius, boxShadow: `0px 12px 32px ${theme.shadow}` },
          boxPosition,
          shadow,
        ]}
      />
      <Animated.View style={[styles.box, { backgroundColor: theme.surface, borderRadius: radius }, box]}>
        <Animated.View style={[{ height: list.height }, slide]}>
          <View ref={keys} focusable onKeyDown={onKeyDown} accessibilityLabel={accessibilityLabel} style={styles.keys}>
            <Animated.ScrollView
              ref={scrollRef}
              onScroll={onScroll}
              scrollEventThrottle={16}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}
            >
              <Animated.View
                style={[
                  styles.highlight,
                  { backgroundColor: faded(theme.track, 0.18), borderRadius: Math.max(0, radius - PADDING) },
                  marker,
                ]}
              />
              {labels.map((label, i) => (
                <NativePressable
                  key={i}
                  onPressIn={() => setActive(i, false)}
                  onHoverIn={() => setActive(i, false)}
                  onPress={() => close(i)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: i === selected }}
                >
                  <Row label={label} color={theme.onSurface}>
                    {i === selected && (
                      <Svg width={20} height={20} viewBox="0 0 24 24">
                        <Path fill={theme.accent} d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                      </Svg>
                    )}
                  </Row>
                </NativePressable>
              ))}
            </Animated.ScrollView>
          </View>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[styles.outline, { borderRadius: radius }, outline]} />
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fieldBox: { alignSelf: 'stretch' },
  field: { overflow: 'hidden' },
  row: { height: ROW, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  label: { flex: 1, fontSize: 16, lineHeight: 22.4 },
  shadow: { position: 'absolute' },
  box: { position: 'absolute', overflow: 'hidden' },
  outline: { ...StyleSheet.absoluteFill, borderWidth: 1 },
  keys: { flex: 1, outlineWidth: 0 },
  content: { paddingVertical: PADDING },
  highlight: { position: 'absolute', left: PADDING, right: PADDING, top: PADDING, height: ROW },
});
