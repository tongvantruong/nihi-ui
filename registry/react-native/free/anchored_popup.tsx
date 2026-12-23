// ---nihi
// title: Anchored Popup
// description: Opens any content next to the view that was tapped, flips to stay on screen and grows out of its anchor.
// category: foundation
// tags: popover, popup, overlay, menu, dropdown, anchor, position
// use: A small panel belongs to one control, such as a filter, a color picker or a quick form.
// avoid: The content needs the whole screen or several steps. Use Spring Bottom Sheet.
// keys: Escape = Closes the popup | Tab = Stays inside the popup
// motion: Springs out of the edge that touches its anchor.
// ---

import { useEffect, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import {
  I18nManager,
  Modal,
  Pressable as NativePressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';

/** Flutter's Curves.easeOutBack: cubic-bezier(0.175, 0.885, 0.32, 1.275). */
function easeOutBack(x: number): number {
  'worklet';
  const bezier = (t: number, a: number, b: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let lo = 0;
  let hi = 1;
  let t = x;
  for (let i = 0; i < 20; i++) {
    t = (lo + hi) / 2;
    if (bezier(t, 0.175, 0.32) < x) lo = t;
    else hi = t;
  }
  return bezier(t, 0.885, 1.275);
}

/** A ref to the view an overlay opens next to: `useRef<AnchorView>(null)`. */
export type AnchorView = ComponentRef<typeof View>;

/** Where a view sits in the window. */
export interface AnchorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Measures a view in window coordinates, for placing an overlay next to it. */
export function measureAnchor(anchor: RefObject<AnchorView | null>): Promise<AnchorRect> {
  return new Promise((resolve) => {
    const view = anchor.current;
    if (!view) return resolve({ x: 0, y: 0, width: 0, height: 0 });
    view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

/**
 * Keeps an overlay mounted while it springs out, and gives the 0 to 1
 * progress to draw it with. `rect` is the anchor, measured when it opens.
 */
export function useOverlayPresence(open: boolean, anchor: RefObject<AnchorView | null>) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const progress = useSharedValue(0);
  const [rect, setRect] = useState<AnchorRect | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (open) {
      void measureAnchor(anchor).then((measured) => {
        if (cancelled) return;
        setRect(measured);
        progress.value = still ? 1 : withSpring(1, theme.smooth);
      });
    } else if (still) {
      progress.value = 0;
      setRect(null);
    } else {
      progress.value = withSpring(0, theme.smooth, (finished) => {
        if (finished) runOnJS(setRect)(null);
      });
    }
    return () => {
      cancelled = true;
    };
    // The spring is read when the popup opens or closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return { rect, progress, mounted: rect != null };
}

export interface AnchoredPopupProps {
  /** The view to open next to. Give it `collapsable={false}` on Android. */
  anchor: RefObject<AnchorView | null>;
  /** Whether the popup is shown. Changes are animated. */
  open: boolean;
  /** Called on a tap outside, Escape or the Android back button. Set `open` to false in it. */
  onClose: () => void;
  /** What the popup is, read by screen readers, such as "Filter". */
  accessibilityLabel: string;
  /** Width of the card. */
  width?: number;
  /** Makes the card as wide as the anchor, as a dropdown is. */
  matchAnchorWidth?: boolean;
  /** The content. It scrolls when it is taller than the room on screen. */
  children: ReactNode;
}

/**
 * Shows its children in a card next to `anchor`.
 *
 * It opens below the anchor, or above when there is more room there. It
 * closes by tapping outside, with Escape or with the back button, through
 * `onClose`.
 *
 * ```tsx
 * const anchor = useRef<AnchorView>(null);
 * const [open, setOpen] = useState(false);
 *
 * <View ref={anchor} collapsable={false}>
 *   <SpringButton label="Filter" onPress={() => setOpen(true)} />
 * </View>
 * <AnchoredPopup anchor={anchor} open={open} onClose={() => setOpen(false)} accessibilityLabel="Filter">
 *   <FilterForm />
 * </AnchoredPopup>
 * ```
 */
export function AnchoredPopup({
  anchor,
  open,
  onClose,
  accessibilityLabel,
  width = 240,
  matchAnchorWidth = false,
  children,
}: AnchoredPopupProps) {
  const theme = useNiHiTheme();
  const screen = useWindowDimensions();
  const { rect, progress, mounted } = useOverlayPresence(open, anchor);
  const ltr = !I18nManager.isRTL;

  const r = rect ?? { x: 0, y: 0, width: 0, height: 0 };
  const below = screen.height - (r.y + r.height) - 16;
  const above = r.y - 16;
  const up = below < 220 && above > below;
  const room = Math.min(480, Math.max(48, up ? above : below));
  const cardWidth = Math.min(screen.width - 16, Math.max(48, matchAnchorWidth ? r.width : width));
  // Lines up with the leading edge, then slides back on screen.
  const left = Math.min(screen.width - cardWidth - 8, Math.max(8, ltr ? r.x : r.x + r.width - cardWidth));
  const originX = Math.min(1, Math.max(0, (r.x + r.width / 2 - left) / cardWidth));

  const animated = useAnimatedStyle(() => {
    const t = progress.value;
    return {
      opacity: Math.min(1, Math.max(0, t * 1.6)),
      transform: [{ scale: 0.8 + 0.2 * easeOutBack(Math.min(1, Math.max(0, t))) }],
    };
  });

  return (
    <Modal transparent visible={mounted} animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <NativePressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityLabel={`Close ${accessibilityLabel}`}
        accessibilityRole="button"
      />
      <Animated.View
        accessibilityViewIsModal
        aria-modal
        role="dialog"
        aria-label={accessibilityLabel}
        style={[
          styles.card,
          {
            left,
            width: cardWidth,
            maxHeight: room,
            backgroundColor: theme.surface,
            borderColor: theme.line,
            borderRadius: theme.radiusMedium,
            boxShadow: `0px 10px 28px ${theme.shadow}`,
            transformOrigin: `${originX * 100}% ${up ? '100%' : '0%'}`,
          },
          up ? { bottom: screen.height - r.y + 8 } : { top: r.y + r.height + 8 },
          animated,
        ]}
      >
        <ScrollView bounces={false} style={{ borderRadius: theme.radiusMedium }}>
          {children}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', borderWidth: 1 },
});
