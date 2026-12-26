// ---nihi
// title: Tree View
// description: Nested folders that open with a spring, with guide lines that show what belongs where.
// category: lists
// tags: tree, folders, files, nested, hierarchy, explorer, outline
// use: Files, categories and other things nested more than one level.
// avoid: There is only one level. Use Spring Accordion.
// keys: Arrow Up or Down = Moves between rows | Arrow Right = Opens a folder | Arrow Left = Closes a folder, or goes to its parent | Home or End = First or last row | Letters = Jump to a row by its name | Enter or Space = Opens a folder or picks a file
// a11y: Folders announce whether they are expanded, and every row says its level.
// motion: Children unfold from under their folder.
// ---

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/nihi_theme.dart';
import 'arrow_key_group.dart';
import 'pressable.dart';
import 'spring_builder.dart';

/// A folder or file of a [TreeView].
@immutable
class TreeNode {
  /// Creates a node. Give it [children] to make it a folder.
  const TreeNode(this.label, {this.children, this.icon});

  /// The name.
  final String label;

  /// What is inside. Null makes it a leaf.
  final List<TreeNode>? children;

  /// Replaces the default folder or file icon.
  final IconData? icon;
}

/// Nested rows that open and close.
///
/// ```dart
/// TreeView(
///   nodes: const [
///     TreeNode('Photos', children: [TreeNode('cover.jpg')]),
///   ],
///   onSelected: (node) => open(node),
/// )
/// ```
class TreeView extends StatefulWidget {
  /// Creates a tree.
  const TreeView({
    super.key,
    required this.nodes,
    this.onSelected,
    this.initiallyOpen = const {},
  });

  /// The top level.
  final List<TreeNode> nodes;

  /// Called with a tapped leaf.
  final ValueChanged<TreeNode>? onSelected;

  /// Folders that start open.
  final Set<TreeNode> initiallyOpen;

  @override
  State<TreeView> createState() => _TreeViewState();
}

class _TreeViewState extends State<TreeView> {
  late final Set<TreeNode> _open = {...widget.initiallyOpen};
  TreeNode? _selected;

  /// Each row's focus, so Left can go up to the parent folder.
  final Map<TreeNode, FocusNode> _focus = {};
  final Map<TreeNode, TreeNode> _parent = {};

  @override
  void dispose() {
    for (final node in _focus.values) {
      node.dispose();
    }
    super.dispose();
  }

  FocusNode _focusOf(TreeNode node) =>
      _focus.putIfAbsent(node, () => FocusNode(debugLabel: node.label));

  void _toggle(TreeNode node, bool open) =>
      setState(() => open ? _open.add(node) : _open.remove(node));

  @override
  Widget build(BuildContext context) => ArrowKeyGroup(
    axis: Axis.vertical,
    loop: false,
    child: _level(widget.nodes, 0),
  );

  Widget _level(List<TreeNode> nodes, int depth) => Column(
    mainAxisSize: MainAxisSize.min,
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [for (final node in nodes) ..._node(node, depth)],
  );

  Widget _keys(TreeNode node, Widget child) {
    final folder = node.children != null;
    final open = _open.contains(node);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    void inward() {
      if (folder && !open) _toggle(node, true);
    }

    void outward() {
      if (folder && open) return _toggle(node, false);
      _focus[_parent[node]]?.requestFocus();
    }

    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.arrowRight): rtl
            ? outward
            : inward,
        const SingleActivator(LogicalKeyboardKey.arrowLeft): rtl
            ? inward
            : outward,
      },
      child: child,
    );
  }

  List<Widget> _node(TreeNode node, int depth) {
    final theme = NiHiTheme.of(context);
    final folder = node.children != null;
    final open = _open.contains(node);
    final selected = _selected == node;
    for (final child in node.children ?? const <TreeNode>[]) {
      _parent[child] = node;
    }
    return [
      _keys(
        node,
        Pressable(
          focusNode: _focusOf(node),
          onTap: () {
            setState(() {
              if (!folder) {
                _selected = node;
              } else if (!_open.remove(node)) {
                _open.add(node);
              }
            });
            if (!folder) widget.onSelected?.call(node);
          },
          semanticLabel: '${node.label}, level ${depth + 1}',
          expanded: folder ? open : null,
          selected: folder ? null : selected,
          radius: 10,
          scale: 0.98,
          child: Container(
            constraints: const BoxConstraints(minHeight: 44),
            padding: const EdgeInsets.symmetric(horizontal: 6),
            decoration: BoxDecoration(
              color: selected ? theme.fill : null,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Row(
              children: [
                SizedBox(
                  width: 24,
                  child: folder
                      ? SpringBuilder(
                          value: open ? 1 : 0,
                          spring: theme.snappy,
                          builder: (context, t, child) =>
                              Transform.rotate(angle: t * 1.5708, child: child),
                          child: Icon(
                            Icons.chevron_right_rounded,
                            size: 20,
                            color: theme.muted,
                          ),
                        )
                      : null,
                ),
                Icon(
                  node.icon ??
                      (folder
                          ? open
                                ? Icons.folder_open_rounded
                                : Icons.folder_rounded
                          : Icons.insert_drive_file_outlined),
                  size: 20,
                  color: folder ? theme.accent : theme.muted,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    node.label,
                    style: TextStyle(color: theme.onSurface, fontSize: 16),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
      if (folder)
        SpringBuilder(
          value: open ? 1 : 0,
          builder: (context, t, _) => !open && t < 0.001
              ? const SizedBox()
              : ClipRect(
                  child: Align(
                    alignment: Alignment.topCenter,
                    heightFactor: t.clamp(0.0, 1.0),
                    child: Opacity(
                      opacity: t.clamp(0.0, 1.0),
                      child: Container(
                        margin: const EdgeInsetsDirectional.only(start: 17),
                        padding: const EdgeInsetsDirectional.only(start: 6),
                        decoration: BoxDecoration(
                          border: BorderDirectional(
                            start: BorderSide(color: theme.line, width: 1.5),
                          ),
                        ),
                        child: _level(node.children!, depth + 1),
                      ),
                    ),
                  ),
                ),
        ),
    ];
  }
}
