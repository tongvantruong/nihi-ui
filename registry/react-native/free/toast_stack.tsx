// ---nihi
// title: Toast Stack
// description: Short messages that pile up at the bottom edge, fan out on hover or tap, and can be flung away.
// category: feedback
// tags: toast, snackbar, notification, message, undo, stack, spring
// use: Short feedback that needs no answer, optionally with an undo action.
// avoid: People must read or decide something. Use Spring Alert.
// keys: Tab = Reaches the action of a message
// a11y: Messages are announced, and they stay until dismissed while a screen reader is on.
// motion: Messages pile up, fan out on touch and can be thrown away.
// ---

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable as NativePressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  makeMutable,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';

/** A message shown by `show` from useToastStack. */
export interface Toast {
  /** The main line. Say what happened. */
  title: string;
  /** Optional detail below the title. */
  message?: string;
  /** Label of an optional button, such as "Undo". */
  actionLabel?: string;
  /** Called when the button is pressed. The toast then leaves. */
  onAction?: () => void;
  /** How long it stays, in milliseconds. Null keeps it until it is dismissed. */
  duration?: number | null;
}

/** Shows and dismisses toasts. Get it with useToastStack. */
export interface ToastStackController {
  /** Adds a toast to the front of the pile. */
  show: (toast: Toast) => void;
  /** Dismisses every toast. */
  clear: () => void;
}

const ToastStackContext = createContext<ToastStackController | null>(null);

/** The nearest ToastStack above this component. */
export function useToastStack(): ToastStackController {
  const controller = useContext(ToastStackContext);
  if (!controller) throw new Error('No ToastStack found above this component.');
  return controller;
}

interface Entry {
  id: number;
  toast: Toast;
  /** 0 when absent, 1 when settled. Every position in the pile derives from this. */
  presence: SharedValue<number>;
  /** Sideways offset in points. */
  drag: SharedValue<number>;
  /** Measured height of the card. */
  height: SharedValue<number>;
  leaving: boolean;
}

const LIMIT = 4;
const CLOSE = 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';

export interface ToastStackProps {
  /** The content under the toasts. */
  children: ReactNode;
  /** The widest a toast can be. */
  maxWidth?: number;
  /** Space below the pile, for a home indicator or tab bar. */
  bottomInset?: number;
}

/**
 * Hosts toasts above its children.
 *
 * Put one around the whole app, then show messages from anywhere below it.
 * Hovering or tapping the pile fans it out and pauses the timers. Toasts
 * leave with a sideways swipe or their close button, and never leave by
 * themselves while a screen reader is on.
 *
 * ```tsx
 * <ToastStack>
 *   <App />
 * </ToastStack>
 *
 * const toasts = useToastStack();
 * toasts.show({ title: 'Link copied' });
 * ```
 */
export function ToastStack({ children, maxWidth = 380, bottomInset = 0 }: ToastStackProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  /** Newest first. */
  const [entries, setEntries] = useState<Entry[]>([]);
  const latest = useRef(entries);
  latest.current = entries;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const fan = useSharedValue(0);
  const fanned = useRef(false);
  const [screenReader, setScreenReader] = useState(false);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const hoverExit = useRef<ReturnType<typeof setTimeout>>(undefined);
  const nextId = useRef(0);
  const touchedToast = useRef(false);
  const bottom = 16 + bottomInset;

  useEffect(() => {
    void AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader);
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    const pending = timers.current;
    return () => {
      subscription.remove();
      clearTimeout(hoverExit.current);
      pending.forEach(clearTimeout);
    };
  }, []);

  // Kept in refs so the handlers below always see the current values.
  const screenReaderRef = useRef(screenReader);
  screenReaderRef.current = screenReader;
  const widthRef = useRef(size.width);
  widthRef.current = size.width;

  const remove = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setEntries((list) => list.filter((e) => e.id !== id));
  }, []);

  const dismiss = useCallback(
    (id: number, velocity = 0) => {
      const entry = latest.current.find((e) => e.id === id);
      if (!entry || entry.leaving) return;
      clearTimeout(timers.current.get(id));
      timers.current.delete(id);
      if (still) return remove(id);
      setEntries((list) => list.map((e) => (e.id === id ? { ...e, leaving: true } : e)));
      if (entry.drag.value !== 0) {
        entry.drag.value = withSpring(Math.sign(entry.drag.value) * widthRef.current, { ...theme.smooth, velocity });
      }
      entry.presence.value = withSpring(0, theme.snappy, (finished) => {
        if (finished) runOnJS(remove)(id);
      });
    },
    [still, theme, remove],
  );

  const startTimer = useCallback(
    (entry: Entry) => {
      clearTimeout(timers.current.get(entry.id));
      timers.current.delete(entry.id);
      const duration = entry.toast.duration === undefined ? 5000 : entry.toast.duration;
      if (duration == null || fanned.current || screenReaderRef.current) return;
      timers.current.set(
        entry.id,
        setTimeout(() => dismiss(entry.id), duration),
      );
    },
    [dismiss],
  );

  const pauseTimer = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  const setFanned = useCallback(
    (next: boolean) => {
      clearTimeout(hoverExit.current);
      if (fanned.current === next) return;
      fanned.current = next;
      fan.value = still ? (next ? 1 : 0) : withSpring(next ? 1 : 0, theme.smooth);
      for (const entry of latest.current) {
        if (next) pauseTimer(entry.id);
        else if (!entry.leaving) startTimer(entry);
      }
    },
    [fan, still, theme, pauseTimer, startTimer],
  );

  useEffect(() => {
    if (entries.length === 0) setFanned(false);
  }, [entries.length, setFanned]);

  const show = useCallback(
    (toast: Toast) => {
      const entry: Entry = {
        id: nextId.current++,
        toast,
        presence: makeMutable(0),
        drag: makeMutable(0),
        height: makeMutable(0),
        leaving: false,
      };
      const staying = latest.current.filter((e) => !e.leaving);
      latest.current = [entry, ...latest.current];
      setEntries((list) => [entry, ...list]);
      entry.presence.value = still ? 1 : withSpring(1, theme.smooth);
      AccessibilityInfo.announceForAccessibility(toast.message ? `${toast.title}. ${toast.message}` : toast.title);
      startTimer(entry);
      if (staying.length + 1 > LIMIT) dismiss(staying[staying.length - 1]!.id);
    },
    [still, theme, startTimer, dismiss],
  );

  const clear = useCallback(() => latest.current.forEach((e) => dismiss(e.id)), [dismiss]);

  const endDrag = useCallback(
    (id: number, velocity: number) => {
      const entry = latest.current.find((e) => e.id === id);
      if (!entry) return;
      const offset = entry.drag.value;
      const flicked = Math.abs(velocity) > 600 && Math.sign(velocity) === Math.sign(offset);
      if (Math.abs(offset) > 110 || flicked) {
        dismiss(id, velocity);
      } else {
        entry.drag.value = still ? 0 : withSpring(0, { ...theme.bouncy, velocity });
        startTimer(entry);
      }
    },
    [dismiss, startTimer, still, theme],
  );

  const controller = useMemo(() => ({ show, clear }), [show, clear]);
  const width = Math.max(0, Math.min(maxWidth, size.width - 32));
  const pile = entries.map((e) => ({ presence: e.presence, height: e.height }));

  return (
    <ToastStackContext.Provider value={controller}>
      <View
        style={styles.host}
        onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        // A press outside the pile folds it, without taking the press away from what is under it.
        onPointerDown={() => {
          if (!touchedToast.current) setFanned(false);
          touchedToast.current = false;
        }}
      >
        {children}
        {/* Painted back to front. */}
        {entries
          .map((entry, index) => (
            <ToastItem
              key={entry.id}
              entry={entry}
              index={index}
              pile={pile}
              fan={fan}
              bottom={bottom}
              left={(size.width - width) / 2}
              width={width}
              onTouched={() => {
                touchedToast.current = true;
              }}
              onHover={(inside) => {
                clearTimeout(hoverExit.current);
                if (inside) setFanned(true);
                // Waits, so crossing a gap doesn't close the fan.
                else hoverExit.current = setTimeout(() => setFanned(false), 200);
              }}
              onTap={() => setFanned(true)}
              onDragStart={() => pauseTimer(entry.id)}
              onDragEnd={(velocity) => endDrag(entry.id, velocity)}
              onClose={() => dismiss(entry.id)}
              onAction={() => {
                entry.toast.onAction?.();
                dismiss(entry.id);
              }}
            />
          ))
          .reverse()}
      </View>
    </ToastStackContext.Provider>
  );
}

interface ToastItemProps {
  entry: Entry;
  index: number;
  pile: { presence: SharedValue<number>; height: SharedValue<number> }[];
  fan: SharedValue<number>;
  bottom: number;
  left: number;
  width: number;
  onTouched: () => void;
  onHover: (inside: boolean) => void;
  onTap: () => void;
  onDragStart: () => void;
  onDragEnd: (velocity: number) => void;
  onClose: () => void;
  onAction: () => void;
}

function ToastItem({
  entry,
  index,
  pile,
  fan,
  bottom,
  left,
  width,
  onTouched,
  onHover,
  onTap,
  onDragStart,
  onDragEnd,
  onClose,
  onAction,
}: ToastItemProps) {
  const theme = useNiHiTheme();
  const { presence, drag, height, leaving } = entry;
  const start = useSharedValue(0);

  const pan = usePanGesture({
    enabled: !leaving,
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],
    onActivate: () => {
      'worklet';
      cancelAnimation(drag);
      start.value = drag.value;
      runOnJS(onDragStart)();
    },
    onUpdate: (event) => {
      'worklet';
      drag.value = start.value + event.translationX;
    },
    onDeactivate: (event) => {
      'worklet';
      runOnJS(onDragEnd)(event.velocityX);
    },
  });
  const tap = useTapGesture({
    enabled: !leaving,
    onActivate: () => {
      'worklet';
      runOnJS(onTap)();
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  /** How much of the toast is hidden behind the ones in front of it. */
  const place = useAnimatedStyle(() => {
    let piled = 0;
    let fanned = 0;
    let depth = 0;
    for (let i = 0; i < index; i++) {
      const p = pile[i]!.presence.value;
      piled += p * 12;
      fanned += p * (pile[i]!.height.value + 8);
      depth += p;
    }
    const f = Math.min(1, Math.max(0, fan.value));
    const lift = piled + (fanned - piled) * fan.value;
    // Toasts rise in from below the edge, but fade out where they are.
    const hidden = leaving ? 0 : (1 - presence.value) * (height.value + bottom);
    const buried = Math.max(0, depth) * (1 - f);
    return {
      opacity: Math.min(1, Math.max(0, presence.value)) * Math.min(1, Math.max(0, 3 - buried)),
      transform: [
        { translateY: hidden - lift },
        { translateX: drag.value },
        { scale: Math.max(0.6, 1 - 0.05 * buried) },
      ],
    };
  });
  // Only the front toast is readable while they are piled up.
  const readable = useAnimatedStyle(() => {
    let depth = 0;
    for (let i = 0; i < index; i++) depth += pile[i]!.presence.value;
    const buried = Math.max(0, depth) * (1 - Math.min(1, Math.max(0, fan.value)));
    return { opacity: Math.min(1, Math.max(0, 1 - buried)) };
  });

  const { title, message, actionLabel } = entry.toast;
  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        pointerEvents={leaving ? 'none' : 'auto'}
        onPointerDown={onTouched}
        onPointerEnter={() => onHover(true)}
        onPointerLeave={() => onHover(false)}
        onLayout={(e) => {
          height.value = e.nativeEvent.layout.height;
        }}
        style={[
          styles.card,
          {
            bottom,
            left,
            width,
            backgroundColor: theme.surface,
            borderRadius: theme.radiusMedium,
            borderColor: `${theme.track}4D`,
            boxShadow: `0px 8px 24px ${theme.shadow}`,
          },
          place,
        ]}
      >
        <Animated.View accessibilityLiveRegion="polite" style={[styles.row, readable]}>
          <View style={styles.texts}>
            <Text style={[styles.title, { color: theme.onSurface }]}>{title}</Text>
            {message != null && <Text style={[styles.message, { color: theme.muted }]}>{message}</Text>}
          </View>
          {actionLabel != null && (
            <NativePressable
              onPress={onAction}
              accessibilityRole="button"
              accessibilityLabel={actionLabel}
              style={({ pressed }) => [styles.action, pressed && { backgroundColor: theme.fill }]}
            >
              <Text style={[styles.actionLabel, { color: theme.accent }]}>{actionLabel}</Text>
            </NativePressable>
          )}
          <NativePressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={({ pressed }) => [styles.close, pressed && { backgroundColor: theme.fill }]}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24">
              <Path fill={theme.muted} d={CLOSE} />
            </Svg>
          </NativePressable>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1, alignSelf: 'stretch' },
  card: { position: 'absolute', borderWidth: 1, transformOrigin: 'top' },
  row: { flexDirection: 'row', alignItems: 'center', paddingStart: 18, paddingEnd: 6, paddingVertical: 6 },
  texts: { flex: 1, paddingVertical: 8 },
  title: { fontSize: 15, lineHeight: 15 * 1.45, fontWeight: '500' },
  message: { fontSize: 14, lineHeight: 14 * 1.45 },
  action: {
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  close: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
