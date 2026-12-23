// ---nihi
// title: Chat Thread
// description: Message bubbles that join into groups, spring in from the sender's side and show when someone is typing.
// category: lists
// tags: chat, messages, bubbles, conversation, typing indicator, messenger, support
// use: Conversations between people or with an assistant.
// avoid: The texts are long comments with titles. Use cards.
// a11y: Each bubble is read with its sender. New messages are announced.
// motion: New bubbles spring up from the bottom corner. Typing dots wave.
// ---

import { useRef } from 'react';
import { I18nManager, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useNiHiTheme } from '../theme/nihi_theme';
import { LoadingDots } from './loading_dots';
import { useSpring } from './spring_builder';

/** One message of a ChatThread. */
export interface ChatMessage {
  /** Stays the same for the life of the message. */
  id: string | number;
  /** What was said. */
  text: string;
  /** Name of the other person. Leave it out for messages sent from this device. */
  sender?: string;
  /** Small text under the bubble, such as "Read 14:02". */
  status?: string;
}

export interface ChatThreadProps {
  /** The messages, oldest first. */
  messages: ChatMessage[];
  /** Name of the person who is typing. Leave it out to hide the dots. */
  typing?: string;
  /** Whether to be only as tall as the messages, without scrolling. */
  shrinkWrap?: boolean;
}

/**
 * A conversation that starts at the bottom and stays scrolled to the newest
 * message.
 *
 * ```tsx
 * <ChatThread messages={messages} typing="Mara" />
 * ```
 */
export function ChatThread({ messages, typing, shrinkWrap = false }: ChatThreadProps) {
  const theme = useNiHiTheme();
  const scroller = useRef<ScrollViewInstance>(null);

  const content = (
    <>
      {messages.map((message, i) => (
        <Bubble key={message.id} messages={messages} index={i} />
      ))}
      {typing != null && (
        <View
          accessible
          accessibilityLabel={`${typing} is typing`}
          accessibilityLiveRegion="polite"
          style={[styles.typing, { backgroundColor: theme.fill }]}
        >
          <LoadingDots color={theme.muted} size={7} accessibilityLabel={`${typing} is typing`} />
        </View>
      )}
    </>
  );

  if (shrinkWrap) return <View style={styles.list}>{content}</View>;
  return (
    <ScrollView
      ref={scroller}
      style={styles.fill}
      contentContainerStyle={[styles.list, styles.bottom]}
      onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}
    >
      {content}
    </ScrollView>
  );
}

function Bubble({ messages, index: i }: { messages: ChatMessage[]; index: number }) {
  const theme = useNiHiTheme();
  const message = messages[i]!;
  const mine = message.sender == null;
  const sameAs = (other: number) => other >= 0 && other < messages.length && messages[other]!.sender === message.sender;
  const joinsAbove = sameAs(i - 1);
  const joinsBelow = sameAs(i + 1);
  const top = joinsAbove ? 6 : 20;
  const bottom = joinsBelow ? 6 : 20;
  const last = i === messages.length - 1;
  // Only a message that arrives last springs in; the rest are already there.
  const t = useSpring(1, { from: last ? 0.5 : 1, spring: theme.bouncy });
  const end = mine !== I18nManager.isRTL;
  const grow = useAnimatedStyle(() => ({
    transform: [{ scale: t.value }],
    transformOrigin: end ? 'right bottom' : 'left bottom',
  }));

  return (
    <Animated.View
      accessible
      accessibilityLabel={`${message.sender ?? 'You'}: ${message.text}`}
      accessibilityValue={message.status ? { text: message.status } : undefined}
      accessibilityLiveRegion={!mine && last ? 'polite' : 'none'}
      style={[styles.slot, { alignSelf: mine ? 'flex-end' : 'flex-start' }, grow]}
    >
      <View style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
        {!mine && !joinsAbove && <Text style={[styles.sender, { color: theme.muted }]}>{message.sender}</Text>}
        <View
          style={[
            styles.bubble,
            {
              marginTop: joinsAbove ? 3 : mine ? 10 : 0,
              backgroundColor: mine ? theme.accent : theme.fill,
              borderTopStartRadius: mine ? 20 : top,
              borderBottomStartRadius: mine ? 20 : bottom,
              borderTopEndRadius: mine ? top : 20,
              borderBottomEndRadius: mine ? bottom : 20,
            },
          ]}
        >
          <Text style={[styles.text, { color: mine ? theme.onAccent : theme.onSurface }]}>{message.text}</Text>
        </View>
        {message.status != null && <Text style={[styles.status, { color: theme.muted }]}>{message.status}</Text>}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { padding: 14, alignSelf: 'stretch' },
  bottom: { flexGrow: 1, justifyContent: 'flex-end' },
  slot: { width: '80%' },
  sender: { paddingTop: 10, paddingHorizontal: 14, paddingBottom: 3, fontSize: 13, lineHeight: 13 * 1.45 },
  bubble: { paddingHorizontal: 15, paddingVertical: 9 },
  text: { fontSize: 16, lineHeight: 16 * 1.35 },
  status: { paddingTop: 4, paddingHorizontal: 6, fontSize: 13, lineHeight: 13 * 1.45 },
  typing: {
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderRadius: 22,
  },
});
