// ---nihi
// title: Tree View
// description: Nested folders that open with a spring, with guide lines that show what belongs where.
// category: lists
// tags: tree, folders, files, nested, hierarchy, explorer, outline
// use: Files, categories and other things nested more than one level.
// avoid: There is only one level. Use Spring Accordion.
// keys: Tab = Moves between rows | Enter or Space = Opens a folder or picks a file
// a11y: Folders announce whether they are expanded, and every row says its level.
// motion: Children unfold from under their folder.
// ---

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

const CHEVRON =
  'M9.28 6.7C8.91 7.08 8.91 7.73 9.28 8.11L13.17 12L9.28 15.89C8.91 16.27 8.91 16.92 9.28 17.3C9.7 17.67 10.31 17.67 10.69 17.3L15.28 12.7C15.7 12.33 15.7 11.67 15.28 11.3L10.69 6.7C10.31 6.33 9.7 6.33 9.28 6.7Z';
const FOLDER_OPEN =
  'M20.02 6H12L10.59 4.59C10.22 4.22 9.7 3.98 9.19 3.98H3.98C2.91 3.98 2.02 4.92 2.02 6V18C2.02 19.08 2.91 20.02 3.98 20.02H20.02C21.09 20.02 21.98 19.08 21.98 18V8.02C21.98 6.89 21.09 6 20.02 6ZM18.98 18H5.02C4.45 18 3.98 17.53 3.98 17.02V9C3.98 8.44 4.45 8.02 5.02 8.02H18.98C19.55 8.02 20.02 8.44 20.02 9V17.02C20.02 17.53 19.55 18 18.98 18Z';
const FOLDER =
  'M10.59 4.59C10.22 4.22 9.7 3.98 9.19 3.98H3.98C2.91 3.98 2.02 4.92 2.02 6V18C2.02 19.08 2.91 20.02 3.98 20.02H20.02C21.09 20.02 21.98 19.08 21.98 18V8.02C21.98 6.89 21.09 6 20.02 6H12L10.59 4.59Z';
const FILE =
  'M14.02 2.02H6C4.92 2.02 4.03 2.91 4.03 3.98L3.98 20.02C3.98 21.09 4.88 21.98 6 21.98H18C19.08 21.98 20.02 21.09 20.02 20.02V8.02L14.02 2.02ZM6 20.02V3.98H12.98V9H18V20.02H6Z';

function Glyph({ d, color, size }: { d: string; color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d={d} />
    </Svg>
  );
}

/** A folder or file of a TreeView. Give it children to make it a folder. */
export interface TreeNode {
  /** The name. */
  label: string;
  /** What is inside. Leave it out for a leaf. */
  children?: TreeNode[];
  /** Replaces the default folder or file icon. */
  icon?: NiHiIcon;
}

export interface TreeViewProps {
  /** The top level. */
  nodes: TreeNode[];
  /** Called with a pressed leaf. */
  onSelect?: (node: TreeNode) => void;
  /** Folders that start open, as the same objects that are in nodes. */
  initiallyOpen?: TreeNode[];
}

/**
 * Nested rows that open and close.
 *
 * ```tsx
 * <TreeView
 *   nodes={[{ label: 'Photos', children: [{ label: 'cover.jpg' }] }]}
 *   onSelect={(node) => open(node)}
 * />
 * ```
 */
export function TreeView({ nodes, onSelect, initiallyOpen = [] }: TreeViewProps) {
  const [open, setOpen] = useState(() => new Set(initiallyOpen));
  const [selected, setSelected] = useState<TreeNode | null>(null);
  const press = (node: TreeNode) => {
    if (node.children == null) {
      setSelected(node);
      onSelect?.(node);
      return;
    }
    setOpen((now) => {
      const next = new Set(now);
      if (!next.delete(node)) next.add(node);
      return next;
    });
  };
  return <Level nodes={nodes} depth={0} open={open} selected={selected} onPress={press} />;
}

interface LevelProps {
  nodes: TreeNode[];
  depth: number;
  open: Set<TreeNode>;
  selected: TreeNode | null;
  onPress: (node: TreeNode) => void;
}

function Level(props: LevelProps) {
  return (
    <View style={styles.level}>
      {props.nodes.map((node, i) => (
        <Node key={`${node.label}-${i}`} node={node} {...props} />
      ))}
    </View>
  );
}

function Node({ node, depth, open: openSet, selected, onPress }: LevelProps & { node: TreeNode }) {
  const theme = useNiHiTheme();
  const folder = node.children != null;
  const open = openSet.has(node);
  const isSelected = selected === node;
  const turn = useSpring(open ? 1 : 0, { spring: theme.snappy });
  const reveal = useSpring(open ? 1 : 0);
  const height = useSharedValue(0);
  // Children stay mounted until they have finished closing.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  useAnimatedReaction(
    () => reveal.value < 0.001,
    (closed, before) => {
      if (closed && closed !== before && !open) runOnJS(setMounted)(false);
    },
    [open],
  );

  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 1.5708}rad` }] }));
  const body = useAnimatedStyle(() => {
    const t = Math.min(Math.max(reveal.value, 0), 1);
    return { height: height.value * t, opacity: t };
  });
  const Icon = node.icon;
  const iconColor = folder ? theme.accent : theme.muted;

  return (
    <View>
      <Pressable
        onPress={() => onPress(node)}
        accessibilityLabel={`${node.label}, level ${depth + 1}`}
        accessibilityState={folder ? { expanded: open } : { selected: isSelected }}
        radius={10}
        scale={0.98}
      >
        <View style={[styles.row, isSelected && { backgroundColor: theme.fill }]}>
          <View style={styles.chevron}>
            {folder && (
              <Animated.View style={chevron}>
                <Glyph d={CHEVRON} color={theme.muted} size={20} />
              </Animated.View>
            )}
          </View>
          {Icon ? (
            <Icon color={iconColor} size={20} />
          ) : (
            <Glyph d={folder ? (open ? FOLDER_OPEN : FOLDER) : FILE} color={iconColor} size={20} />
          )}
          <Text style={[styles.label, { color: theme.onSurface }]}>{node.label}</Text>
        </View>
      </Pressable>
      {folder && mounted && (
        <Animated.View style={[styles.clip, body]}>
          <View
            style={[styles.children, { borderStartColor: theme.line }]}
            onLayout={(event) => {
              height.value = event.nativeEvent.layout.height;
            }}
          >
            <Level nodes={node.children!} depth={depth + 1} open={openSet} selected={selected} onPress={onPress} />
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  level: { alignSelf: 'stretch' },
  row: { minHeight: 44, paddingHorizontal: 6, borderRadius: 10, flexDirection: 'row', alignItems: 'center' },
  chevron: { width: 24 },
  label: { flex: 1, marginStart: 10, fontSize: 16, lineHeight: 23 },
  clip: { overflow: 'hidden' },
  children: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    marginStart: 17,
    paddingStart: 6,
    borderStartWidth: 1.5,
  },
});
