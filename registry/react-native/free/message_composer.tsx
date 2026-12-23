// ---nihi
// title: Message Composer
// description: A chat input that grows with its text and swaps the microphone for a send button as soon as there is something to send.
// category: inputs
// tags: chat, message, composer, textarea, send, comment, reply, ai prompt
// use: Chats, comments and prompts for an assistant.
// avoid: The text is a form answer. Use Spring Text Field.
// keys: Enter = Sends on a hardware keyboard | Shift Enter = Starts a new line
// motion: The send button springs in and the box grows line by line.
// ---

import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useReducedMotion, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';
import { SpringIconButton } from './spring_icon_button';

const LINE = 24;
const PADDING = 13;

const glyph =
  (d: string): NiHiIcon =>
  ({ color, size }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d={d} />
    </Svg>
  );

const Add = glyph(
  'M18 13h-5v5c0 .55-.45 1-1 1s-1-.45-1-1v-5H6c-.55 0-1-.45-1-1s.45-1 1-1h5V6c0-.55.45-1 1-1s1 .45 1 1v5h5c.55 0 1 .45 1 1s-.45 1-1 1z',
);
const MicNone = glyph(
  'M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm-1-9c0-.55.45-1 1-1s1 .45 1 1v6c0 .55-.45 1-1 1s-1-.45-1-1V5zm6.91 6c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15a.998.998 0 0 0-.98-.85c-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08a6.993 6.993 0 0 0 5.91-5.78c.1-.6-.39-1.14-1-1.14z',
);
const ArrowUpward = glyph(
  'M13 19V7.83l4.88 4.88c.39.39 1.03.39 1.42 0a.996.996 0 0 0 0-1.41l-6.59-6.59a.996.996 0 0 0-1.41 0l-6.6 6.58a.996.996 0 1 0 1.41 1.41L11 7.83V19c0 .55.45 1 1 1s1-.45 1-1z',
);

export interface MessageComposerProps {
  /** Called with the trimmed text. The box empties itself. */
  onSend: (text: string) => void;
  /** Shows a plus button when set. */
  onAttach?: () => void;
  /** Shows a microphone while the box is empty when set. */
  onVoice?: () => void;
  /** Shown while empty, and read as the field's name. Defaults to "Message". */
  hint?: string;
  /** How tall the box grows, in lines, before it scrolls. Defaults to 5. */
  maxLines?: number;
}

/**
 * A growing text box with a send button.
 *
 * ```tsx
 * <MessageComposer hint="Message Mara" onSend={(text) => chat.send(text)} onAttach={pickFile} />
 * ```
 */
export function MessageComposer({ onSend, onAttach, onVoice, hint = 'Message', maxLines = 5 }: MessageComposerProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const [text, setText] = useState('');
  const [lines, setLines] = useState(1);
  const ready = text.trim().length > 0;

  const send = () => {
    const trimmed = text.trim();
    if (trimmed.length === 0) return;
    if (theme.haptics && Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setText('');
    setLines(1);
    onSend(trimmed);
  };

  const target = Math.min(lines, maxLines) * LINE + PADDING * 2;
  const grow = useAnimatedStyle(() => ({
    height: still ? target : withTiming(target, { duration: 160, easing: Easing.out(Easing.cubic) }),
  }));

  return (
    <View style={[styles.box, { backgroundColor: theme.fill }]}>
      {onAttach ? (
        <SpringIconButton icon={Add} accessibilityLabel="Attach" filled={false} size={46} onPress={onAttach} />
      ) : (
        <View style={styles.spacer} />
      )}
      <Animated.View style={[styles.field, grow]}>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          scrollEnabled={lines > maxLines}
          onContentSizeChange={(event) => {
            const height = event.nativeEvent.contentSize.height;
            setLines(Math.max(1, Math.round((height - PADDING * 2) / LINE)));
          }}
          onKeyPress={(event) => {
            const native = event.nativeEvent as { key: string; shiftKey?: boolean; isComposing?: boolean };
            // Enter also confirms a word in Japanese or Chinese keyboards.
            if (native.key !== 'Enter' || native.shiftKey || native.isComposing) return;
            event.preventDefault();
            send();
          }}
          autoCapitalize="sentences"
          placeholder={hint}
          placeholderTextColor={theme.muted}
          accessibilityLabel={hint}
          cursorColor={theme.accent}
          selectionColor={theme.accent}
          style={[styles.input, { color: theme.onSurface }]}
        />
      </Animated.View>
      {!ready && onVoice ? (
        <SpringIconButton
          icon={MicNone}
          accessibilityLabel="Record a voice message"
          filled={false}
          size={46}
          onPress={onVoice}
        />
      ) : (
        <SendButton ready={ready} onPress={send} />
      )}
    </View>
  );
}

/** The round send button: faded and smaller until there is text. */
function SendButton({ ready, onPress }: { ready: boolean; onPress: () => void }) {
  const theme = useNiHiTheme();
  const t = useSpring(ready ? 1 : 0.8, { from: 0.5, spring: theme.bouncy });
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: t.value }] }));
  return (
    <Pressable onPress={ready ? onPress : undefined} accessibilityLabel="Send" radius={23} scale={0.86}>
      <Animated.View style={grow}>
        <View style={[styles.send, { backgroundColor: theme.accent, opacity: ready ? 1 : 0.35 }]}>
          <ArrowUpward color={theme.onAccent} size={24} />
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'flex-end', padding: 5, borderRadius: 28 },
  spacer: { width: 12 },
  field: { flex: 1, overflow: 'hidden' },
  input: {
    flex: 1,
    fontSize: 16,
    lineHeight: LINE,
    paddingVertical: PADDING,
    paddingHorizontal: 4,
    textAlignVertical: 'top',
    outlineWidth: 0,
  },
  send: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
