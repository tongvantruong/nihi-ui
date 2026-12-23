// ---nihi
// title: Morph Dialog
// description: A dialog that grows out of the element that opened it and collapses back into it, on one interruptible spring.
// category: overlays
// tags: dialog, modal, container transform, shared element, popup, spring
// use: A short decision or a few details that belong to the element that was tapped.
// avoid: Nothing on screen leads to it. Use Spring Alert.
// keys: Escape = Closes the dialog
// a11y: The dialog is announced as a modal view with its name, and focus stays inside until it closes.
// motion: One spring drives the size, corners and content, and can be reversed halfway.
// ---

import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  Modal,
  Pressable as NativePressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutRectangle,
} from 'react-native';
import Animated, {
  interpolateColor,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

/** Space kept between the dialog and the edges of the screen. */
const MARGIN = 24;

export interface MorphDialogProps<T> {
  /** Draws the trigger. It must call `open`, usually from a button; `open` resolves to the value passed to `close`, or null. */
  renderClosed: (open: () => Promise<T | null>) => ReactNode;
  /** Draws the dialog content. Call `close` with a result to collapse it. It scrolls when taller than the screen. */
  renderDialog: (close: (value?: T) => void) => ReactNode;
  /** The dialog's name, announced by screen readers when it opens. */
  accessibilityLabel: string;
  /** The widest the dialog can be. */
  maxWidth?: number;
  /** Surface color at the trigger end. Match it to the trigger's background. Defaults to the theme's accent. */
  closedColor?: string;
  /** Corner radius at the trigger end. Defaults to a fully rounded pill. */
  closedRadius?: number;
  /** Dialog background. Defaults to the theme's surface. */
  dialogColor?: string;
  /** Whether tapping outside, or pressing Escape or Back, closes the dialog. */
  barrierDismissible?: boolean;
}

interface Opened {
  rect: LayoutRectangle;
  resolve: (value: unknown) => void;
}

/**
 * A trigger that transforms into a dialog.
 *
 * `renderClosed` draws the trigger in the page. Calling its `open` expands
 * it; the promise resolves with the value passed to `close`. The dialog also
 * closes with the barrier, Escape and the Back button. With reduced motion it
 * appears without the transform.
 *
 * ```tsx
 * <MorphDialog<boolean>
 *   accessibilityLabel="Delete project"
 *   renderClosed={(open) => <SpringButton label="Delete" onPress={open} />}
 *   renderDialog={(close) => <DeleteProjectForm onConfirm={() => close(true)} />}
 * />
 * ```
 */
export function MorphDialog<T>({
  renderClosed,
  renderDialog,
  accessibilityLabel,
  maxWidth = 400,
  closedColor,
  closedRadius,
  dialogColor,
  barrierDismissible = true,
}: MorphDialogProps<T>) {
  const theme = useNiHiTheme();
  const trigger = useRef<ComponentRef<typeof View>>(null);
  const [opened, setOpened] = useState<Opened | null>(null);

  const measure = () =>
    new Promise<LayoutRectangle | null>((resolve) => {
      const node = trigger.current;
      if (!node) return resolve(null);
      node.measureInWindow((x, y, width, height) => resolve(width > 0 ? { x, y, width, height } : null));
    });

  const open = async (): Promise<T | null> => {
    if (opened) return null;
    const rect = await measure();
    if (!rect) return null;
    return new Promise<T | null>((resolve) => {
      setOpened({ rect, resolve: resolve as (value: unknown) => void });
    });
  };

  return (
    <>
      {/* The trigger stays in place but hidden until the surface has collapsed onto it. */}
      <View ref={trigger} collapsable={false} style={{ opacity: opened ? 0 : 1 }}>
        {renderClosed(open)}
      </View>
      {opened && (
        <MorphSurface
          rect={opened.rect}
          remeasure={measure}
          closed={renderClosed(async () => null)}
          renderDialog={renderDialog as (close: (value?: unknown) => void) => ReactNode}
          accessibilityLabel={accessibilityLabel}
          maxWidth={maxWidth}
          closedColor={closedColor ?? theme.accent}
          closedRadius={closedRadius ?? Math.min(opened.rect.width, opened.rect.height) / 2}
          dialogColor={dialogColor ?? theme.surface}
          dismissible={barrierDismissible}
          onClosed={(value) => {
            setOpened(null);
            opened.resolve(value ?? null);
          }}
        />
      )}
    </>
  );
}

interface MorphSurfaceProps {
  rect: LayoutRectangle;
  remeasure: () => Promise<LayoutRectangle | null>;
  closed: ReactNode;
  renderDialog: (close: (value?: unknown) => void) => ReactNode;
  accessibilityLabel: string;
  maxWidth: number;
  closedColor: string;
  closedRadius: number;
  dialogColor: string;
  dismissible: boolean;
  onClosed: (value: unknown) => void;
}

function MorphSurface({
  rect,
  remeasure,
  closed,
  renderDialog,
  accessibilityLabel,
  maxWidth,
  closedColor,
  closedRadius,
  dialogColor,
  dismissible,
  onClosed,
}: MorphSurfaceProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const screen = useWindowDimensions();
  const t = useSharedValue(0);
  // The trigger's bounds, read again on close in case the page moved.
  const bx = useSharedValue(rect.x);
  const by = useSharedValue(rect.y);
  const bw = useSharedValue(rect.width);
  const bh = useSharedValue(rect.height);
  const endHeight = useSharedValue(0);
  const closing = useRef(false);
  const started = useRef(false);

  const areaWidth = Math.max(0, screen.width - MARGIN * 2);
  const areaHeight = Math.max(0, screen.height - MARGIN * 2);
  const width = Math.min(maxWidth, areaWidth);
  const endX = (screen.width - width) / 2;

  const close = async (value?: unknown) => {
    if (closing.current) return;
    closing.current = true;
    const now = await remeasure();
    if (now) {
      bx.value = now.x;
      by.value = now.y;
      bw.value = now.width;
      bh.value = now.height;
    }
    if (still) {
      onClosed(value);
      return;
    }
    // Starting from the current value and velocity keeps the motion continuous
    // when the dialog is closed while it is still opening.
    t.value = withSpring(0, theme.snappy, (finished) => {
      if (finished) runOnJS(onClosed)(value);
    });
  };

  const onDialogLayout = (height: number) => {
    endHeight.value = height;
    if (started.current) return;
    started.current = true;
    t.value = still ? 1 : withSpring(1, theme.smooth);
  };

  const scrim = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, t.value)) }));

  const geometry = () => {
    'worklet';
    const h = endHeight.value;
    const endY = (screen.height - h) / 2;
    const left = bx.value + (endX - bx.value) * t.value;
    const top = by.value + (endY - by.value) * t.value;
    const w = Math.max(0, bw.value + (width - bw.value) * t.value);
    const hh = Math.max(0, bh.value + (h - bh.value) * t.value);
    // Springs may carry the size slightly past the end; grow around the center.
    return { left: left + (bw.value + (width - bw.value) * t.value - w) / 2, top, width: w, height: hh };
  };

  const surface = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, t.value));
    const g = geometry();
    const radius = closedRadius + (theme.radiusLarge - closedRadius) * k;
    return {
      ...g,
      borderRadius: Math.min(Math.max(0, radius), Math.min(g.width, g.height) / 2),
      backgroundColor: interpolateColor(Math.min(1, k / 0.5), [0, 1], [closedColor, dialogColor]),
    };
  });
  const shadow = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, t.value));
    const g = geometry();
    const radius = closedRadius + (theme.radiusLarge - closedRadius) * k;
    return {
      ...g,
      top: g.top + 12 * k,
      opacity: k,
      borderRadius: Math.min(Math.max(0, radius), Math.min(g.width, g.height) / 2),
    };
  });
  // The trigger leaves before the dialog content arrives.
  const closedLayer = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(1, Math.max(0, t.value / 0.3)),
  }));
  const dialogLayer = useAnimatedStyle(() => {
    const g = geometry();
    const scale = width === 0 ? 1 : g.width / width;
    return {
      opacity: Math.min(1, Math.max(0, (t.value - 0.25) / 0.45)),
      transform: [{ scale }],
    };
  });

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => {
        if (dismissible) void close();
      }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }, scrim]}>
        <NativePressable
          style={StyleSheet.absoluteFill}
          onPress={dismissible ? () => close() : undefined}
          accessible={false}
          focusable={false}
        />
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[styles.absolute, { backgroundColor: dialogColor, boxShadow: `0px 0px 40px ${theme.shadow}` }, shadow]}
      />
      <Animated.View style={[styles.absolute, styles.clip, surface]}>
        <Animated.View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={[StyleSheet.absoluteFill, styles.center, closedLayer]}
        >
          <View style={{ width: rect.width, height: rect.height }}>{closed}</View>
        </Animated.View>
        <Animated.View
          accessibilityLabel={accessibilityLabel}
          accessibilityViewIsModal
          aria-modal
          role="dialog"
          style={[styles.dialog, { width }, dialogLayer]}
        >
          <ScrollView
            style={{ maxHeight: areaHeight }}
            bounces={false}
            onLayout={(event) => onDialogLayout(event.nativeEvent.layout.height)}
          >
            {renderDialog(close)}
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  absolute: { position: 'absolute' },
  clip: { overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  dialog: { position: 'absolute', left: 0, top: 0, transformOrigin: 'left top' },
});
