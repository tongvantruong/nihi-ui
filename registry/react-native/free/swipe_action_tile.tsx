// ---nihi
// title: Swipe Action Tile
// description: A list row that slides aside to reveal actions, or runs the first one with a long swipe.
// category: lists
// tags: swipe, list, delete, archive, dismissible, mail, slidable
// use: Quick actions on rows, such as archiving mail.
// avoid: Swiping is the only way to reach the action. Repeat it in a menu or detail screen.
// a11y: Every action is also offered as a custom action, so nobody has to swipe.
// motion: Buttons grow with the swipe, and the row springs back with the speed of the finger.
// ---

import { useState, type ReactNode } from 'react';
import { I18nManager, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';

const BUTTON = 80;

/** One button behind a SwipeActionTile. */
export interface SwipeAction {
  /** One word. */
  label: string;
  /** Drawn above the label. */
  icon: NiHiIcon;
  /** Called when pressed, or by a long swipe if it is the first action. */
  onPress: () => void;
  /** Background. Defaults to the theme's accent. */
  color?: string;
}

export interface SwipeActionTileProps {
  /** The actions. The first one sits at the edge and runs on a long swipe. */
  actions: SwipeAction[];
  /** The row. */
  children: ReactNode;
  /** Background of the row, which covers the actions. Defaults to the theme's surface. */
  background?: string;
}

/**
 * A row with actions behind its trailing edge.
 *
 * ```tsx
 * <SwipeActionTile
 *   actions={[
 *     { label: 'Archive', icon: Archive, onPress: archive },
 *     { label: 'Pin', icon: Pin, onPress: pin },
 *   ]}
 * >
 *   <MailRow />
 * </SwipeActionTile>
 * ```
 */
export function SwipeActionTile({ actions, children, background }: SwipeActionTileProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const sign = I18nManager.isRTL ? 1 : -1;
  // How far the row has moved aside, in points.
  const shift = useSharedValue(0);
  const start = useSharedValue(0);
  const width = useSharedValue(1);
  const armedValue = useSharedValue(false);
  const [armed, setArmed] = useState(false);
  const [showing, setShowing] = useState(false);
  const open = BUTTON * actions.length;

  const springTo = (target: number, velocity = 0) => {
    shift.value = still ? target : withSpring(target, { ...theme.smooth, velocity });
  };

  const onArm = (now: boolean) => {
    setArmed(now);
    if (theme.haptics && Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const run = (action: SwipeAction) => {
    armedValue.value = false;
    setArmed(false);
    springTo(0);
    action.onPress();
  };

  const end = (velocity: number) => {
    if (armedValue.value) {
      run(actions[0]!);
      return;
    }
    const opens = Math.abs(velocity) > 300 ? velocity > 0 : shift.value > open / 2;
    springTo(opens ? open : 0, velocity);
  };

  // Mounts the buttons only while the row is moved aside.
  useAnimatedReaction(
    () => shift.value > 0,
    (now, before) => {
      if (now !== before) runOnJS(setShowing)(now);
    },
  );

  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],
    onActivate: () => {
      'worklet';
      start.value = shift.value;
    },
    onUpdate: (event) => {
      'worklet';
      shift.value = Math.min(Math.max(start.value + sign * event.translationX, 0), width.value);
      const now = shift.value > width.value * 0.62;
      if (now !== armedValue.value) {
        armedValue.value = now;
        runOnJS(onArm)(now);
      }
    },
    onDeactivate: (event) => {
      'worklet';
      runOnJS(end)(sign * event.velocityX);
    },
  });

  const row = useAnimatedStyle(() => ({ transform: [{ translateX: sign * shift.value }] }));
  const tray = useAnimatedStyle(() => ({ width: Math.max(0, shift.value) }));

  return (
    <View
      style={styles.clip}
      onLayout={(event) => {
        width.value = event.nativeEvent.layout.width;
      }}
    >
      {showing && (
        <Animated.View style={[styles.tray, tray]}>
          {actions
            .map((action, i) => [action, i] as const)
            .reverse()
            // Past the point of no return the first action takes all the room.
            .filter(([, i]) => !armed || i === 0)
            .map(([action, i]) => {
              const Icon = action.icon;
              const ink = action.color == null ? theme.onAccent : theme.surface;
              return (
                <Pressable
                  key={i}
                  onPress={() => run(action)}
                  accessibilityRole="button"
                  accessibilityLabel={action.label}
                  style={[styles.button, { backgroundColor: action.color ?? theme.accent }]}
                >
                  <Icon color={ink} size={24} />
                  <Text numberOfLines={1} style={[styles.label, { color: ink }]}>
                    {action.label}
                  </Text>
                </Pressable>
              );
            })}
        </Animated.View>
      )}
      <GestureDetector gesture={pan}>
        <Animated.View
          accessible
          accessibilityActions={actions.map((action) => ({ name: action.label, label: action.label }))}
          onAccessibilityAction={(event) =>
            actions.find((action) => action.label === event.nativeEvent.actionName)?.onPress()
          }
          style={[{ backgroundColor: background ?? theme.surface }, row]}
        >
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden', alignSelf: 'stretch' },
  tray: { position: 'absolute', top: 0, bottom: 0, end: 0, flexDirection: 'row' },
  button: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
});
