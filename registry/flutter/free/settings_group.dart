// ---nihi
// title: Settings Group
// description: Rows in one rounded card with icons, values, switches and chevrons, for settings screens.
// category: lists
// tags: settings, list, preferences, list tile, group, menu, profile
// use: Settings, profile and detail screens.
// avoid: The rows are messages or products with their own layout.
// keys: Arrow Up or Down = Moves between rows | Tab = Moves into and out of the group | Enter or Space = Activates the focused row
// a11y: A row and its value are read as one sentence.
// motion: Rows sink slightly while pressed. Switches use Tactile Switch.
// ---

import 'package:flutter/material.dart';

import '../theme/nihi_theme.dart';
import 'pressable.dart';
import 'tactile_switch.dart';
import '../free/arrow_key_group.dart';

/// One row of a [SettingsGroup].
@immutable
class SettingsRow {
  /// A row that opens something. Shows a chevron when [onTap] is set.
  const SettingsRow({
    required this.title,
    this.icon,
    this.subtitle,
    this.value,
    this.onTap,
    this.destructive = false,
  }) : isOn = null,
       onChanged = null;

  /// A row with a switch.
  const SettingsRow.toggle({
    required this.title,
    required bool this.isOn,
    required this.onChanged,
    this.icon,
    this.subtitle,
  }) : value = null,
       onTap = null,
       destructive = false;

  /// Main text.
  final String title;

  /// Icon at the start.
  final IconData? icon;

  /// Smaller text under the title.
  final String? subtitle;

  /// The current choice, at the end.
  final String? value;

  /// Called when the row is tapped.
  final VoidCallback? onTap;

  /// Draws the title in the danger color.
  final bool destructive;

  /// Whether the switch is on. Null means the row has no switch.
  final bool? isOn;

  /// Called with the requested state of the switch.
  final ValueChanged<bool>? onChanged;
}

/// Rows joined in one card.
///
/// ```dart
/// SettingsGroup(
///   title: 'Notifications',
///   rows: [
///     SettingsRow.toggle(title: 'Push', isOn: push, onChanged: setPush),
///     SettingsRow(title: 'Sound', value: 'Marimba', onTap: pickSound),
///   ],
/// )
/// ```
class SettingsGroup extends StatelessWidget {
  /// Creates a group.
  const SettingsGroup({super.key, required this.rows, this.title, this.footer});

  /// The rows, from top to bottom.
  final List<SettingsRow> rows;

  /// Heading above the card.
  final String? title;

  /// Explanation under the card.
  final String? footer;

  @override
  Widget build(BuildContext context) {
    final theme = NiHiTheme.of(context);
    Widget note(String text, {bool header = false}) => Semantics(
      header: header,
      child: Padding(
        padding: EdgeInsets.fromLTRB(16, header ? 0 : 8, 16, header ? 8 : 0),
        child: Text(
          text,
          style: TextStyle(color: theme.muted, fontSize: 14, height: 1.4),
        ),
      ),
    );
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (title != null) note(title!, header: true),
        DecoratedBox(
          decoration: BoxDecoration(
            color: theme.fill,
            borderRadius: BorderRadius.circular(theme.radiusMedium),
          ),
          child: ArrowKeyGroup(
            axis: Axis.vertical,
            typeAhead: false,
            child: Column(
              children: [
                for (final (i, row) in rows.indexed) ...[
                  if (i > 0)
                    Divider(
                      height: 1,
                      indent: row.icon == null ? 16 : 54,
                      color: theme.line,
                    ),
                  _row(theme, row),
                ],
              ],
            ),
          ),
        ),
        if (footer != null) note(footer!),
      ],
    );
  }

  Widget _row(NiHiTheme theme, SettingsRow row) {
    final color = row.destructive ? theme.danger : theme.onSurface;
    final content = Container(
      constraints: const BoxConstraints(minHeight: 54),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      child: Row(
        children: [
          if (row.icon != null) ...[
            Icon(row.icon, size: 23, color: color),
            const SizedBox(width: 15),
          ],
          Expanded(
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(row.title, style: TextStyle(color: color, fontSize: 16)),
                  if (row.subtitle != null)
                    Text(
                      row.subtitle!,
                      style: TextStyle(color: theme.muted, fontSize: 14),
                    ),
                ],
              ),
            ),
          ),
          if (row.value != null)
            Expanded(
              child: Text(
                row.value!,
                textAlign: TextAlign.end,
                style: TextStyle(color: theme.muted, fontSize: 16),
              ),
            ),
          if (row.isOn != null)
            TactileSwitch(
              value: row.isOn!,
              onChanged: row.onChanged,
              semanticLabel: row.title,
            )
          else if (row.onTap != null)
            Icon(Icons.chevron_right_rounded, color: theme.muted),
        ],
      ),
    );
    if (row.onTap == null) return content;
    return Pressable(
      onTap: row.onTap,
      semanticLabel: [row.title, ?row.subtitle, ?row.value].join(', '),
      scale: 0.98,
      child: content,
    );
  }
}
