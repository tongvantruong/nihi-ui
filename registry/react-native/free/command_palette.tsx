// ---nihi
// title: Command Palette
// description: Type a few letters to run anything. The highlight glides between results, the panel resizes to fit, and commands can open further lists.
// category: navigation
// tags: command palette, search, cmd k, spotlight, launcher, keyboard, menu, fuzzy
// use: Apps with many actions, on tablets, desktop or the web.
// avoid: A phone app with fewer than ten actions. Use Spring Nav Bar and Search Field.
// keys: Arrow Up or Down = Moves the highlight | Enter = Runs the command | Escape = Goes back or closes
// a11y: The highlighted result is announced while the text field keeps the focus.
// motion: The highlight glides, and the panel springs to the height of its results.
// ---

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Modal,
  PixelRatio,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';

/** A #RRGGBB or rgb(a) color with its opacity multiplied by `a`. */
function withAlpha(color: string, a: number): string {
  if (color.startsWith('#') && color.length === 7) {
    const n = parseInt(color.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }
  const parts = color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 1];
  return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${(parts[3] ?? 1) * a})`;
}

const SEARCH =
  'M15.52 14.02H14.72L14.44 13.73C15.42 12.61 15.98 11.11 15.98 9.52C15.98 5.91 13.08 3 9.52 3C5.91 3 3 5.91 3 9.52C3 13.08 5.91 15.98 9.52 15.98C11.11 15.98 12.61 15.42 13.73 14.44L14.02 14.72V15.52L18.98 20.48L20.48 18.98L15.52 14.02ZM9.52 14.02C7.03 14.02 5.02 12 5.02 9.52C5.02 7.03 7.03 5.02 9.52 5.02C12 5.02 14.02 7.03 14.02 9.52C14.02 12 12 14.02 9.52 14.02Z';
const BACK = 'M20.02 11.02H7.83L13.41 5.39L12 3.98L3.98 12L12 20.02L13.41 18.61L7.83 12.98H20.02V11.02Z';
const CHEVRON = 'M9.98 6 8.58 7.41 13.17 12 8.58 16.59 9.98 18 15.98 12 9.98 6Z';

function Glyph({ d, color, size }: { d: string; color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d={d} />
    </Svg>
  );
}

/** Something a command palette can do. Give it either onPress or children. */
export interface Command {
  /** Name of the command. */
  title: string;
  /** Shown before the title. */
  icon?: NiHiIcon;
  /** Heading the command is listed under before the user types. */
  group?: string;
  /** Other words that find this command. */
  keywords?: string[];
  /** Keyboard shortcut shown at the end, such as `⌘N`. Display only. */
  shortcut?: string;
  /** Called after the palette closed. */
  onPress?: () => void;
  /** Commands listed when this one is chosen. */
  children?: Command[];
}

/**
 * Finds `query` in `text`, as one piece or as letters in the same order.
 * Returns a score and the positions of the matching letters, or null.
 */
export function matchCommand(query: string, text: string): [number, number[]] | null {
  if (query.length === 0) return [0, []];
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  // Lowercasing can change the length of a few scripts' letters.
  if (t.length !== text.length) return t.includes(q) ? [50, []] : null;
  const startsWord = (i: number) => i === 0 || t[i - 1] === ' ' || t[i - 1] === '-';
  const whole: number[] = [];
  for (let i = t.indexOf(q); i >= 0; i = t.indexOf(q, i + 1)) whole.push(i);
  if (whole.length > 0) {
    const at = whole.find(startsWord) ?? whole[0]!;
    return [(startsWord(at) ? 300 : 200) - at, Array.from({ length: q.length }, (_, i) => at + i)];
  }
  const hits: number[] = [];
  let score = 100;
  let from = 0;
  for (const letter of q.split('')) {
    if (letter === ' ') continue;
    let at = t.indexOf(letter, from);
    if (at < 0) return null;
    // Prefers the start of a later word over the middle of this one.
    for (let i = at; i >= 0; i = t.indexOf(letter, i + 1)) {
      if (startsWord(i)) {
        const rest = q.substring(q.indexOf(letter) + 1);
        if (rest.length === 0 || t.indexOf(rest[0]!, i + 1) >= 0) at = i;
        break;
      }
    }
    score -= startsWord(at) ? 0 : at - from;
    hits.push(at);
    from = at + 1;
  }
  return [score, hits];
}

/** A line in the list: a command, or a heading. */
interface Row {
  command?: Command;
  heading?: string;
  hits: number[];
  top: number;
}

export interface CommandPaletteProps {
  /** Whether the palette is open. */
  visible: boolean;
  /** Called when the palette asks to close: a command ran, Escape, or a tap outside. */
  onClose: () => void;
  /** The commands. */
  commands: Command[];
  /** Placeholder of the search field. Defaults to "Search commands". */
  hint?: string;
  /** Shown when nothing matches. Defaults to "Nothing found". */
  emptyLabel?: string;
  /** Widest the panel gets. Defaults to 560. */
  maxWidth?: number;
}

/**
 * A searchable list of commands above the page.
 *
 * Up and down move the highlight and Enter runs it. In a nested list, Escape
 * or Backspace in an empty field goes back. A command's onPress runs after
 * the palette has closed.
 *
 * ```tsx
 * <CommandPalette
 *   visible={open}
 *   onClose={() => setOpen(false)}
 *   commands={[
 *     { title: 'New project', icon: Add, shortcut: '⌘N', onPress: createProject },
 *     {
 *       title: 'Change theme',
 *       icon: Contrast,
 *       children: [
 *         { title: 'Light', onPress: useLight },
 *         { title: 'Dark', onPress: useDark },
 *       ],
 *     },
 *   ]}
 * />
 * ```
 */
export function CommandPalette({
  visible,
  onClose,
  commands,
  hint = 'Search commands',
  emptyLabel = 'Nothing found',
  maxWidth = 560,
}: CommandPaletteProps) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const shown = useSharedValue(0);
  const chosen = useRef<Command | null>(null);

  const finish = () => {
    setMounted(false);
    const command = chosen.current;
    chosen.current = null;
    command?.onPress?.();
  };

  useEffect(() => {
    if (visible) {
      setMounted(true);
      shown.value = still ? 1 : withSpring(1, theme.snappy);
    } else if (still) {
      shown.value = 0;
      finish();
    } else {
      shown.value = withSpring(0, { ...theme.snappy, overshootClamping: true }, (done) => {
        if (done) runOnJS(finish)();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const scrim = useAnimatedStyle(() => ({ opacity: Math.min(Math.max(shown.value, 0), 1) }));
  const panel = useAnimatedStyle(() => ({
    opacity: Math.min(Math.max(shown.value, 0), 1),
    transform: [{ scale: 0.95 + 0.05 * shown.value }],
    transformOrigin: 'top',
  }));

  return (
    <Modal transparent visible={mounted} onRequestClose={onClose} animationType="none" statusBarTranslucent>
      <View style={styles.fill} accessibilityViewIsModal>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }, scrim]} />
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
        />
        <View style={styles.place} pointerEvents="box-none">
          <View style={{ flex: 1 }} pointerEvents="none" />
          <Animated.View style={[styles.panelBox, { maxWidth }, panel]}>
            {mounted && (
              <Panel
                commands={commands}
                hint={hint}
                emptyLabel={emptyLabel}
                onRun={(command) => {
                  chosen.current = command;
                  onClose();
                }}
                onClose={onClose}
              />
            )}
          </Animated.View>
          <View style={{ flex: 9 }} pointerEvents="none" />
        </View>
      </View>
    </Modal>
  );
}

function Panel({
  commands,
  hint,
  emptyLabel,
  onRun,
  onClose,
}: {
  commands: Command[];
  hint: string;
  emptyLabel: string;
  onRun: (command: Command) => void;
  onClose: () => void;
}) {
  const theme = useNiHiTheme();
  const still = useReducedMotion();
  const window = useWindowDimensions();
  const scroller = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const [query, setQuery] = useState('');
  const [path, setPath] = useState<Command[]>([]);
  const [selected, setSelected] = useState(-1);
  const highlight = useSharedValue(0);
  const height = useSharedValue(0);
  const slide = useSharedValue(0);
  const ready = useRef(false);

  const scale = PixelRatio.getFontScale();
  const rowHeight = Math.max(48, 16 * scale * 1.4 + 20);
  const headingHeight = 13 * scale * 1.4 + 18;
  const limit = Math.min(Math.max(window.height * 0.86 - 150, rowHeight), 380);

  const { rows, extent } = useMemo(() => {
    const all = path.length === 0 ? commands : (path[path.length - 1]!.children ?? []);
    const q = query.trim();
    const found: [number, Command, number[]][] = [];
    for (const command of all) {
      const title = matchCommand(q, command.title);
      let keyword: number | null = null;
      for (const word of command.keywords ?? []) {
        const m = matchCommand(q, word);
        if (m) keyword = keyword == null ? m[0] : Math.max(keyword, m[0]);
      }
      if (title == null && keyword == null) continue;
      found.push([Math.max(title?.[0] ?? 0, Math.floor((keyword ?? 0) / 2)), command, title?.[1] ?? []]);
    }
    // Array.sort is stable, so equals keep their order.
    if (q.length > 0) found.sort((a, b) => b[0] - a[0]);
    let top = 0;
    let group: string | undefined;
    const list: Row[] = [];
    for (const [, command, hits] of found) {
      if (q.length === 0 && command.group != null && command.group !== group) {
        group = command.group;
        list.push({ heading: group, hits: [], top });
        top += headingHeight;
      }
      list.push({ command, hits, top });
      top += rowHeight;
    }
    // An empty list still has one line, saying so.
    return { rows: list, extent: list.length === 0 ? rowHeight : top };
  }, [commands, path, query, rowHeight, headingHeight]);

  // A new list highlights its first command and springs to its height.
  useEffect(() => {
    const first = rows.findIndex((row) => row.command != null);
    setSelected(first);
    if (first >= 0) highlight.value = rows[first]!.top;
    const target = Math.min(extent, limit);
    height.value = still || !ready.current ? target : withSpring(target, theme.snappy);
    ready.current = true;
    scroller.current?.scrollTo({ y: 0, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, extent, limit]);

  const highlightRow = (index: number, scroll = true) => {
    if (index === selected) return;
    setSelected(index);
    const row = rows[index]!;
    highlight.value = still ? row.top : withSpring(row.top, theme.snappy);
    if (!scroll) return;
    AccessibilityInfo.announceForAccessibility(row.command!.title);
    const visibleTop = scrollY.current;
    const view = Math.min(extent, limit);
    const heading = index > 0 && rows[index - 1]!.command == null;
    const start = heading ? rows[index - 1]!.top : row.top;
    if (start < visibleTop) {
      scroller.current?.scrollTo({ y: start, animated: false });
    } else if (row.top + rowHeight > visibleTop + view) {
      scroller.current?.scrollTo({
        y: Math.min(row.top + rowHeight - view, Math.max(0, extent - view)),
        animated: false,
      });
    }
  };

  const step = (direction: number) => {
    if (selected < 0) return;
    let next = selected;
    do {
      next = (next + direction + rows.length) % rows.length;
    } while (rows[next]!.command == null);
    highlightRow(next);
  };

  const open = (change: (old: Command[]) => Command[], from: number) => {
    setPath(change);
    setQuery('');
    slide.value = still ? 0 : from;
    if (!still) slide.value = withSpring(0, theme.snappy);
  };
  const back = () => open((old) => old.slice(0, -1), -1);
  const run = (command: Command) => {
    if (theme.haptics && Platform.OS !== 'web') void Haptics.selectionAsync();
    if ((command.children ?? []).length === 0) onRun(command);
    else open((old) => [...old, command], 1);
  };

  const list = useAnimatedStyle(() => ({ height: Math.max(0, height.value) + 16 }));
  const slid = useAnimatedStyle(() => ({
    opacity: Math.min(Math.max(1 - Math.abs(slide.value), 0), 1),
    transform: [{ translateX: slide.value * 40 }],
  }));
  const glow = useAnimatedStyle(() => ({ top: highlight.value }));

  const nested = path.length > 0;
  return (
    <View
      accessibilityLabel={hint}
      style={[
        styles.panel,
        {
          backgroundColor: theme.surface,
          borderRadius: theme.radiusLarge - 4,
          boxShadow: `0px 20px 48px ${theme.shadow}`,
        },
      ]}
    >
      <View style={styles.field}>
        {nested ? (
          <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
            <Glyph d={BACK} color={theme.onSurface} size={22} />
          </Pressable>
        ) : (
          <View style={styles.searchIcon}>
            <Glyph d={SEARCH} color={theme.muted} size={22} />
          </View>
        )}
        <TextInput
          value={query}
          onChangeText={setQuery}
          autoFocus
          placeholder={nested ? path[path.length - 1]!.title : hint}
          placeholderTextColor={theme.muted}
          selectionColor={theme.onSurface}
          returnKeyType="go"
          submitBehavior="submit"
          onSubmitEditing={() => {
            const command = rows[selected]?.command;
            if (command) run(command);
          }}
          onKeyPress={(event) => {
            const key = event.nativeEvent.key;
            if (key === 'ArrowDown') step(1);
            else if (key === 'ArrowUp') step(-1);
            else if (key === 'Escape') (nested ? back : onClose)();
            else if (key === 'Backspace' && nested && query.length === 0) back();
          }}
          style={[styles.input, { color: theme.onSurface }]}
        />
      </View>
      <View style={[styles.divider, { backgroundColor: withAlpha(theme.onSurface, 0.1) }]} />
      <Animated.View style={[styles.list, list]}>
        <Animated.View style={[styles.fill, slid]}>
          {rows.length === 0 ? (
            <View style={styles.empty} accessibilityLiveRegion="polite">
              <Text style={[styles.text, { color: theme.muted }]}>{emptyLabel}</Text>
            </View>
          ) : (
            <ScrollView
              ref={scroller}
              keyboardShouldPersistTaps="always"
              onScroll={(event) => {
                scrollY.current = event.nativeEvent.contentOffset.y;
              }}
              scrollEventThrottle={16}
            >
              <View style={{ height: extent }}>
                <Animated.View
                  style={[
                    styles.highlight,
                    {
                      height: rowHeight,
                      backgroundColor: withAlpha(theme.onSurface, 0.08),
                      borderRadius: theme.radiusMedium - 4,
                    },
                    glow,
                  ]}
                />
                {rows.map((row, i) =>
                  row.command == null ? (
                    <View
                      key={`heading ${row.heading}`}
                      style={[styles.heading, { top: row.top, height: headingHeight }]}
                    >
                      <Text
                        accessibilityRole="header"
                        numberOfLines={1}
                        style={[styles.headingText, { color: theme.muted }]}
                      >
                        {row.heading}
                      </Text>
                    </View>
                  ) : (
                    <CommandRow
                      key={`${row.command.title}-${i}`}
                      row={row}
                      height={rowHeight}
                      selected={i === selected}
                      onHighlight={() => highlightRow(i, false)}
                      onPress={() => run(row.command!)}
                    />
                  ),
                )}
              </View>
            </ScrollView>
          )}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

function CommandRow({
  row,
  height,
  selected,
  onHighlight,
  onPress,
}: {
  row: Row;
  height: number;
  selected: boolean;
  onHighlight: () => void;
  onPress: () => void;
}) {
  const theme = useNiHiTheme();
  const command = row.command!;
  const Icon = command.icon;
  const text = command.title;
  const spans: { text: string; hit: boolean }[] = [];
  for (let i = 0; i < text.length;) {
    const hit = row.hits.includes(i);
    let end = i + 1;
    while (end < text.length && row.hits.includes(end) === hit) end++;
    spans.push({ text: text.substring(i, end), hit });
    i = end;
  }
  return (
    <Pressable
      onPressIn={onHighlight}
      onHoverIn={onHighlight}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={command.title}
      accessibilityState={{ selected }}
      style={[styles.row, { top: row.top, height }]}
    >
      {Icon && <Icon color={theme.onSurface} size={20} />}
      <Text numberOfLines={1} style={[styles.text, styles.title, { color: theme.onSurface }]}>
        {spans.map((span, i) => (
          <Text
            key={i}
            style={span.hit ? { fontWeight: '600' } : row.hits.length > 0 ? { color: theme.muted } : undefined}
          >
            {span.text}
          </Text>
        ))}
      </Text>
      {command.shortcut != null && (
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={[styles.shortcut, { color: theme.muted }]}
        >
          {command.shortcut}
        </Text>
      )}
      {(command.children ?? []).length > 0 && <Glyph d={CHEVRON} color={theme.muted} size={20} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  place: { ...StyleSheet.absoluteFill, padding: 16, alignItems: 'center' },
  panelBox: { width: '100%' },
  panel: { overflow: 'hidden' },
  field: { flexDirection: 'row', alignItems: 'center' },
  searchIcon: { paddingStart: 20, paddingEnd: 12 },
  back: { marginStart: 8, width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24 },
  input: {
    flex: 1,
    fontSize: 17,
    lineHeight: 17 * 1.4,
    paddingTop: 18,
    paddingBottom: 18,
    paddingEnd: 20,
    outlineWidth: 0,
  },
  divider: { height: 1 },
  list: { paddingVertical: 8 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 16, lineHeight: 16 * 1.4 },
  highlight: { position: 'absolute', left: 8, right: 8 },
  heading: { position: 'absolute', left: 20, right: 20, justifyContent: 'flex-end', paddingBottom: 6 },
  headingText: { fontSize: 13, lineHeight: 13 * 1.4 },
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
  },
  title: { flex: 1 },
  shortcut: { fontSize: 14, lineHeight: 14 * 1.4 },
});
