// ---nihi
// title: Action Sheet
// description: A short list of actions that rises from the bottom, with a separate cancel button and swipe to dismiss.
// category: overlays
// tags: action sheet, bottom sheet, share, options, menu, cupertino
// use: Choices about one thing, reachable with a thumb, such as photo options.
// avoid: The content scrolls or has several heights. Use Spring Bottom Sheet.
// keys: Tab = Moves between actions | Escape = Cancels
// a11y: Announced as a modal view, and focus stays inside until it closes.
// motion: Springs up from below and can be flicked away.
// ---

import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { Modal, Pressable as NativePressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { Pressable } from './pressable';

/** One row of an action sheet. */
export interface SheetAction<T> {
  /** The text of the row. */
  label: string;
  /** Returned by `showActionSheet` when the row is tapped. */
  value: T;
  /** Icon before the text. */
  icon?: NiHiIcon;
  /** Draws the row in the danger color. */
  destructive?: boolean;
}

/** What an action sheet shows. */
export interface ActionSheetOptions<T> {
  /** Says what the actions are about. */
  title: string;
  /** The rows, from top to bottom. */
  actions: SheetAction<T>[];
  /** A second line under the title. */
  message?: string;
  /** Text of the separate cancel button. Defaults to "Cancel". */
  cancelLabel?: string;
}

interface Request extends ActionSheetOptions<unknown> {
  resolve: (value: unknown) => void;
}

/**
 * Gives a function that shows actions at the bottom and resolves to the
 * picked value, or null, and the element that shows the sheet. Render the
 * element once, anywhere in the screen.
 *
 * ```tsx
 * const [showActionSheet, sheet] = useActionSheet();
 *
 * const changePhoto = async () => {
 *   const source = await showActionSheet({
 *     title: 'Change photo',
 *     actions: [
 *       { label: 'Take a photo', value: 'camera' },
 *       { label: 'Choose from library', value: 'library' },
 *     ],
 *   });
 *   if (source) pickFrom(source);
 * };
 *
 * return (
 *   <>
 *     <SpringButton label="Change photo" onPress={changePhoto} />
 *     {sheet}
 *   </>
 * );
 * ```
 */
export function useActionSheet(): [
  showActionSheet: <T>(options: ActionSheetOptions<T>) => Promise<T | null>,
  sheet: ReactElement | null,
] {
  const [request, setRequest] = useState<Request | null>(null);
  const show = useCallback(
    <T,>(options: ActionSheetOptions<T>) =>
      new Promise<T | null>((resolve) => {
        setRequest((current) => {
          // Only one sheet at a time: a second one is cancelled straight away.
          if (current) {
            resolve(null);
            return current;
          }
          return { ...(options as ActionSheetOptions<unknown>), resolve: resolve as (value: unknown) => void };
        });
      }),
    [],
  );
  const element = request ? (
    <ActionSheet
      {...request}
      onClosed={(value) => {
        setRequest(null);
        request.resolve(value);
      }}
    />
  ) : null;
  return [show as <T>(options: ActionSheetOptions<T>) => Promise<T | null>, element];
}

export interface ActionSheetProps<T> extends ActionSheetOptions<T> {
  /** Called with the picked value, or null, once the sheet has left. */
  onClosed: (value: T | null) => void;
}

/**
 * The sheet itself, shown while it is rendered. Most apps use
 * `useActionSheet`, which renders it for them.
 *
 * ```tsx
 * {open && <ActionSheet title="Share" actions={targets} onClosed={share} />}
 * ```
 */
export function ActionSheet<T>({ title, message, actions, cancelLabel = 'Cancel', onClosed }: ActionSheetProps<T>) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  // 0 is hidden below the screen, 1 fully up.
  const shown = useSharedValue(0);
  const height = useSharedValue(1);
  const start = useSharedValue(0);
  const closing = useRef(false);

  useEffect(() => {
    shown.value = still ? 1 : withSpring(1, theme.smooth);
    // Runs once, as the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = (value: T | null, velocity = 0) => {
    if (closing.current) return;
    closing.current = true;
    if (still) {
      onClosed(value);
      return;
    }
    shown.value = withSpring(0, { ...theme.smooth, velocity, overshootClamping: true }, (finished) => {
      if (finished) runOnJS(onClosed)(value);
    });
  };

  const pan = usePanGesture({
    activeOffsetY: [-6, 6],
    onActivate: () => {
      'worklet';
      start.value = shown.value;
    },
    onUpdate: (event) => {
      'worklet';
      shown.value = Math.min(1, Math.max(0, start.value - event.translationY / height.value));
    },
    onDeactivate: (event) => {
      'worklet';
      if (event.velocityY > 500 || shown.value < 0.6) {
        runOnJS(close)(null, -event.velocityY / height.value);
      } else {
        shown.value = withSpring(1, { ...theme.smooth, velocity: -event.velocityY / height.value });
      }
    },
  });

  const backdrop = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, shown.value)) }));
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - shown.value) * height.value }] }));

  const row = (label: string, onPress: () => void, Icon?: NiHiIcon, ink?: string) => {
    const color = ink ?? theme.onSurface;
    return (
      <Pressable onPress={onPress} accessibilityLabel={label} radius={22} scale={0.98}>
        <View style={styles.row}>
          {Icon && <Icon color={color} size={22} />}
          <Text style={[styles.label, { color }]}>{label}</Text>
        </View>
      </Pressable>
    );
  };

  return (
    <Modal transparent visible statusBarTranslucent navigationBarTranslucent onRequestClose={() => close(null)}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }, backdrop]}>
        <NativePressable
          style={StyleSheet.absoluteFill}
          onPress={() => close(null)}
          accessibilityLabel={cancelLabel}
          focusable={false}
        />
      </Animated.View>
      <View style={styles.bottom} pointerEvents="box-none">
        <GestureDetector gesture={pan}>
          <Animated.View
            accessibilityLabel={title}
            accessibilityViewIsModal
            aria-modal
            onLayout={(event) => {
              height.value = Math.max(1, event.nativeEvent.layout.height);
            }}
            style={[styles.sheet, slide]}
          >
            <View style={[styles.card, styles.list, { backgroundColor: theme.surface }]}>
              <ScrollView bounces={false}>
                <Text style={[styles.header, { color: theme.muted }]}>
                  {[title, message].filter(Boolean).join('\n')}
                </Text>
                {actions.map((action, i) => (
                  <View key={i}>
                    <View style={[styles.divider, { backgroundColor: theme.line }]} />
                    {row(
                      action.label,
                      () => close(action.value),
                      action.icon,
                      action.destructive ? theme.danger : undefined,
                    )}
                  </View>
                ))}
              </ScrollView>
            </View>
            <View style={[styles.card, { backgroundColor: theme.surface }]}>{row(cancelLabel, () => close(null))}</View>
          </Animated.View>
        </GestureDetector>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bottom: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 420, maxHeight: '100%', padding: 10, gap: 8 },
  card: { borderRadius: 22, overflow: 'hidden' },
  list: { flexShrink: 1 },
  header: {
    paddingTop: 16,
    paddingBottom: 12,
    paddingHorizontal: 20,
    fontSize: 14,
    lineHeight: 14 * 1.45,
    textAlign: 'center',
  },
  divider: { height: StyleSheet.hairlineWidth },
  row: {
    minHeight: 56,
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  label: { fontSize: 17, lineHeight: 17 * 1.45, fontWeight: '500', textAlign: 'center', flexShrink: 1 },
});
