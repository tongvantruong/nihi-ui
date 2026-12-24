// ---nihi
// title: Surface Card
// description: A plain card for grouping content, with an optional title row. Tappable cards press down on a spring and keep correct button semantics.
// category: cards
// tags: card, surface, container, panel, section, tile, group, box
// use: Grouping related content on a screen: a summary, a lesson, an account, a settings block.
// avoid: A list of similar rows. Use Settings Group, or rows divided by lines.
// keys: Tab = Moves to a tappable card | Enter or Space = Opens it
// a11y: A tappable card is one button read by its title and subtitle. A plain card is not focusable, so its content reads as usual.
// motion: A tappable card shrinks slightly while pressed and springs back.
// ---

import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';

export interface SurfaceCardProps {
  /** The content under the header. */
  children?: ReactNode;
  /** Header title. */
  title?: string;
  /** Muted line under title. */
  subtitle?: string;
  /** Icon or avatar before the title. */
  leading?: ReactNode;
  /** Shown after the title, such as a value. A tappable card with no trailing shows a chevron. */
  trailing?: ReactNode;
  /** Makes the whole card a button. */
  onPress?: () => void;
  /** Space inside the card. */
  padding?: number;
  /** Adds a soft shadow instead of the hairline border. */
  raised?: boolean;
  /** Background. Defaults to the theme's surface. */
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * A card holding its children, with an optional header.
 *
 * ```tsx
 * <SurfaceCard title="Today" subtitle="3 of 5 lessons" onPress={openPlan}>
 *   {progress}
 * </SurfaceCard>
 * ```
 */
export function SurfaceCard({
  children,
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  padding = 16,
  raised = false,
  color,
  style,
}: SurfaceCardProps) {
  const theme = useNiHiTheme();
  const hasHeader = title != null || leading != null || trailing != null;
  const end =
    trailing ??
    (onPress ? (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Path d="M9.3 6.7 10.7 5.3 17.4 12l-6.7 6.7-1.4-1.4 5.3-5.3z" fill={theme.muted} />
      </Svg>
    ) : null);
  const body = (
    <View
      style={[
        styles.card,
        {
          padding,
          backgroundColor: color ?? theme.surface,
          borderRadius: theme.radiusMedium,
          borderWidth: raised ? 0 : 1,
          borderColor: theme.line,
        },
        raised && [styles.raised, { shadowColor: theme.shadow }],
        style,
      ]}
    >
      {hasHeader && (
        <View style={styles.header}>
          {leading}
          <View style={styles.titles}>
            {title != null && <Text style={[styles.title, { color: theme.onSurface }]}>{title}</Text>}
            {subtitle != null && <Text style={[styles.subtitle, { color: theme.muted }]}>{subtitle}</Text>}
          </View>
          {end}
        </View>
      )}
      {hasHeader && children != null && <View style={styles.gap} />}
      {children}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')}
      scale={0.98}
      radius={theme.radiusMedium}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch' },
  raised: { shadowOpacity: 1, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titles: { flex: 1 },
  title: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
  subtitle: { fontSize: 14, lineHeight: 19 },
  gap: { height: 12 },
});
