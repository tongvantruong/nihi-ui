// ---nihi
// title: Settings Group
// description: Rows in one rounded card with icons, values, switches and chevrons, for settings screens.
// category: lists
// tags: settings, list, preferences, list tile, group, menu, profile
// use: Settings, profile and detail screens.
// avoid: The rows are messages or products with their own layout.
// keys: Tab = Moves between rows | Enter or Space = Opens the row or flips its switch
// a11y: A row and its value are read as one sentence.
// motion: Rows sink slightly while pressed. Switches use Tactile Switch.
// ---

import { Fragment } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme, type NiHiIcon } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { TactileSwitch } from './tactile_switch';

/**
 * One row of a SettingsGroup: a row that opens something (shows a chevron
 * when onPress is set), or a row with a switch when isOn is set.
 */
export interface SettingsRow {
  /** Main text. */
  title: string;
  /** Icon at the start. */
  icon?: NiHiIcon;
  /** Smaller text under the title. */
  subtitle?: string;
  /** The current choice, at the end. */
  value?: string;
  /** Called when the row is pressed. */
  onPress?: () => void;
  /** Draws the title in the danger color. */
  destructive?: boolean;
  /** Whether the switch is on. Leave it out for a row without a switch. */
  isOn?: boolean;
  /** Called with the requested state of the switch. */
  onValueChange?: (value: boolean) => void;
}

export interface SettingsGroupProps {
  /** The rows, from top to bottom. */
  rows: SettingsRow[];
  /** Heading above the card. */
  title?: string;
  /** Explanation under the card. */
  footer?: string;
}

/**
 * Rows joined in one card.
 *
 * ```tsx
 * <SettingsGroup
 *   title="Notifications"
 *   rows={[
 *     { title: 'Push', isOn: push, onValueChange: setPush },
 *     { title: 'Sound', value: 'Marimba', onPress: pickSound },
 *   ]}
 * />
 * ```
 */
export function SettingsGroup({ rows, title, footer }: SettingsGroupProps) {
  const theme = useNiHiTheme();
  return (
    <View style={styles.group}>
      {title != null && (
        <Text accessibilityRole="header" style={[styles.note, styles.header, { color: theme.muted }]}>
          {title}
        </Text>
      )}
      <View style={{ backgroundColor: theme.fill, borderRadius: theme.radiusMedium }}>
        {rows.map((row, i) => (
          <Fragment key={`${row.title}-${i}`}>
            {i > 0 && (
              <View
                style={[styles.divider, { marginStart: row.icon == null ? 16 : 54, backgroundColor: theme.line }]}
              />
            )}
            <Row row={row} />
          </Fragment>
        ))}
      </View>
      {footer != null && <Text style={[styles.note, styles.footer, { color: theme.muted }]}>{footer}</Text>}
    </View>
  );
}

function Row({ row }: { row: SettingsRow }) {
  const theme = useNiHiTheme();
  const color = row.destructive ? theme.danger : theme.onSurface;
  const Icon = row.icon;
  const content = (
    <View style={styles.row}>
      {Icon && (
        <View style={styles.icon}>
          <Icon color={color} size={23} />
        </View>
      )}
      <View style={styles.texts}>
        <Text style={[styles.title, { color }]}>{row.title}</Text>
        {row.subtitle != null && <Text style={[styles.subtitle, { color: theme.muted }]}>{row.subtitle}</Text>}
      </View>
      {row.value != null && <Text style={[styles.value, { color: theme.muted }]}>{row.value}</Text>}
      {row.isOn != null ? (
        <TactileSwitch value={row.isOn} onValueChange={row.onValueChange} accessibilityLabel={row.title} />
      ) : row.onPress != null ? (
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path
            fill={theme.muted}
            d="M9.28 6.7C8.91 7.08 8.91 7.73 9.28 8.11L13.17 12L9.28 15.89C8.91 16.27 8.91 16.92 9.28 17.3C9.7 17.67 10.31 17.67 10.69 17.3L15.28 12.7C15.7 12.33 15.7 11.67 15.28 11.3L10.69 6.7C10.31 6.33 9.7 6.33 9.28 6.7Z"
          />
        </Svg>
      ) : null}
    </View>
  );
  if (row.onPress == null) return content;
  return (
    <Pressable
      onPress={row.onPress}
      accessibilityLabel={[row.title, row.subtitle, row.value].filter((part) => part != null).join(', ')}
      scale={0.98}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { alignSelf: 'stretch' },
  note: { paddingHorizontal: 16, fontSize: 14, lineHeight: 14 * 1.4 },
  header: { paddingBottom: 8 },
  footer: { paddingTop: 8 },
  divider: { height: 1 },
  row: { minHeight: 54, paddingHorizontal: 16, paddingVertical: 4, flexDirection: 'row', alignItems: 'center' },
  icon: { marginEnd: 15 },
  texts: { flex: 1, paddingVertical: 8 },
  title: { fontSize: 16, lineHeight: 16 * 1.45 },
  subtitle: { fontSize: 14, lineHeight: 14 * 1.45 },
  value: { flex: 1, textAlign: 'right', fontSize: 16, lineHeight: 16 * 1.45 },
});
