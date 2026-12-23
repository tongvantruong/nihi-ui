// ---nihi
// title: Spring Alert
// description: A centered alert that asks one question and pops in with a bounce, with an icon and clear buttons.
// category: overlays
// tags: alert, dialog, confirm, modal, warning, delete, question
// use: A decision that has to be made before anything else, such as deleting an account.
// avoid: You only want to report a result. Use Toast Stack. | The dialog belongs to one button. Use Morph Dialog.
// keys: Tab = Moves between the buttons | Escape = Cancels
// a11y: Announced as an alert with its title, and focus stays inside until it closes.
// motion: Scales up from 86% with a small overshoot and fades out quickly.
// ---

import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { Modal, Pressable as NativePressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { SpringButton } from './spring_button';

/** What a spring alert asks. */
export interface SpringAlertOptions {
  /** The question, such as "Delete this album?". */
  title: string;
  /** One or two sentences under the title. */
  message?: string;
  /** Icon above the title, in the accent or danger color. */
  icon?: NiHiIcon;
  /** Text of the confirm button. Defaults to "OK". */
  confirmLabel?: string;
  /** Text of the cancel button. Null hides it, and then only the confirm button closes the alert. Defaults to "Cancel". */
  cancelLabel?: string | null;
  /** Draws the icon and the confirm button in the danger color. */
  destructive?: boolean;
}

interface Request extends SpringAlertOptions {
  resolve: (confirmed: boolean) => void;
}

/**
 * Gives a function that asks a question and resolves to true when it is
 * confirmed, and the element that shows the alert. Render the element once,
 * anywhere in the screen.
 *
 * ```tsx
 * const [showSpringAlert, alert] = useSpringAlert();
 *
 * const remove = async () => {
 *   const confirmed = await showSpringAlert({
 *     title: 'Delete this album?',
 *     message: 'Its 48 photos stay in your library.',
 *     confirmLabel: 'Delete album',
 *     destructive: true,
 *   });
 *   if (confirmed) deleteAlbum();
 * };
 *
 * return (
 *   <>
 *     <SpringButton label="Delete album" variant="danger" onPress={remove} />
 *     {alert}
 *   </>
 * );
 * ```
 */
export function useSpringAlert(): [
  showSpringAlert: (options: SpringAlertOptions) => Promise<boolean>,
  alert: ReactElement | null,
] {
  const [request, setRequest] = useState<Request | null>(null);
  const show = useCallback(
    (options: SpringAlertOptions) =>
      new Promise<boolean>((resolve) => {
        setRequest((current) => {
          // Only one alert at a time: a second one answers no straight away.
          if (current) {
            resolve(false);
            return current;
          }
          return { ...options, resolve };
        });
      }),
    [],
  );
  const element = request ? (
    <SpringAlert
      {...request}
      onClosed={(confirmed) => {
        setRequest(null);
        request.resolve(confirmed);
      }}
    />
  ) : null;
  return [show, element];
}

export interface SpringAlertProps extends SpringAlertOptions {
  /** Called with the answer once the alert has faded out. */
  onClosed: (confirmed: boolean) => void;
}

/**
 * The alert itself, shown while it is rendered. Most apps use
 * `useSpringAlert`, which renders it for them.
 *
 * ```tsx
 * {asking && <SpringAlert title="Sign out?" onClosed={answer} />}
 * ```
 */
export function SpringAlert({
  title,
  message,
  icon: Icon,
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  destructive = false,
  onClosed,
}: SpringAlertProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const fade = useSharedValue(0);
  const scale = useSharedValue(0.86);
  const closing = useRef(false);

  useEffect(() => {
    fade.value = still ? 1 : withTiming(1, { duration: 160 });
    scale.value = still ? 1 : withSpring(1, theme.bouncy);
    // Runs once, as the alert opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = (confirmed: boolean) => {
    if (closing.current) return;
    closing.current = true;
    if (still) {
      onClosed(confirmed);
      return;
    }
    fade.value = withTiming(0, { duration: 160 }, (finished) => {
      if (finished) runOnJS(onClosed)(confirmed);
    });
  };

  const dismissible = cancelLabel != null;
  const backdrop = useAnimatedStyle(() => ({ opacity: fade.value }));
  const card = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => {
        if (dismissible) close(false);
      }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, backdrop]}>
        <NativePressable
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }]}
          onPress={dismissible ? () => close(false) : undefined}
          accessibilityLabel={cancelLabel ?? title}
          accessible={dismissible}
          focusable={false}
        />
        <View style={styles.center} pointerEvents="box-none">
          <Animated.View
            accessibilityRole="alert"
            accessibilityLabel={title}
            accessibilityViewIsModal
            aria-modal
            style={[styles.card, { backgroundColor: theme.surface, borderRadius: theme.radiusLarge }, card]}
          >
            <ScrollView contentContainerStyle={styles.content} bounces={false}>
              {Icon && (
                <View style={styles.icon}>
                  <Icon color={destructive ? theme.danger : theme.accent} size={36} />
                </View>
              )}
              <Text style={[styles.title, { color: theme.onSurface }]}>{title}</Text>
              {message != null && <Text style={[styles.message, { color: theme.muted }]}>{message}</Text>}
              <View style={styles.buttons}>
                <SpringButton
                  label={confirmLabel}
                  expand
                  variant={destructive ? 'danger' : 'primary'}
                  onPress={() => close(true)}
                />
                {cancelLabel != null && (
                  <SpringButton label={cancelLabel} expand variant="ghost" onPress={() => close(false)} />
                )}
              </View>
            </ScrollView>
          </Animated.View>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: 340, maxWidth: '100%', maxHeight: '100%', overflow: 'hidden' },
  content: { padding: 22, alignItems: 'stretch' },
  icon: { alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 21, lineHeight: 21 * 1.25, letterSpacing: -0.3, fontWeight: '500', textAlign: 'center' },
  message: { marginTop: 8, fontSize: 16, lineHeight: 16 * 1.4, textAlign: 'center' },
  buttons: { marginTop: 22, gap: 6 },
});
