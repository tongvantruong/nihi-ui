// ---nihi
// title: Glass
// description: Frosted glass behind any floating surface: blurs what is behind it, tints it and lights its edge. Follows the theme's glass switch, so one setting restyles every component that uses it.
// category: foundation
// tags: glass, liquid glass, frosted, blur, translucent, backdrop, material, surface
// use: A toolbar, notification, search bar or sheet that floats over content.
// avoid: Cards and lists inside the page. Glass is for controls that float above content, and many blurs in a scrolling list are slow.
// a11y: Text on glass changes with what is behind it, so keep the tint strong enough. With "Reduce Transparency" on, it shows the solid tint.
// motion: None of its own.
// ---

import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { useNiHiTheme } from '../theme/nihi_theme';

/** Whether the system asks for solid surfaces (iOS "Reduce Transparency"). */
function useReduceTransparency() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceTransparencyEnabled?.().then((on) => alive && setReduce(on));
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

/** Opaque version of an rgba() or #RRGGBB color. */
const opaque = (c: string) => c.replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/, 'rgb($1,$2,$3)');

/**
 * Frosted glass behind its children while the theme's `glass` is on (or
 * `enabled` is true): it blurs what is behind it, tints it and draws a bright
 * edge. Otherwise it fills with `color`, or nothing. The style's
 * borderRadius also clips the blur.
 *
 * ```tsx
 * <NiHiGlass color={theme.surface} style={{ borderRadius: 28 }}>
 *   {toolbar}
 * </NiHiGlass>
 * ```
 */
export function NiHiGlass({
  children,
  style,
  color,
  tint,
  enabled,
  intensity = 60,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Solid fill used when glass is off. Defaults to no fill. */
  color?: string;
  /** See-through fill over the blur. Defaults to the theme's glassTint. */
  tint?: string;
  /** Overrides the theme's glass switch for this surface. */
  enabled?: boolean;
  /** Blur strength, 1 to 100. */
  intensity?: number;
}) {
  const theme = useNiHiTheme();
  const reduce = useReduceTransparency();
  const glass = enabled ?? theme.glass;
  if (!glass) return <View style={[style, color != null && { backgroundColor: color }]}>{children}</View>;
  const fill = tint ?? theme.glassTint;
  if (reduce) return <View style={[style, { backgroundColor: opaque(fill) }]}>{children}</View>;
  // Dark surfaces get the dark blur material; #RRGGBB brightness under half counts as dark.
  const rgb = /^#([0-9a-f]{6})$/i.exec(theme.surface);
  const n = rgb ? parseInt(rgb[1], 16) : 0xffffff;
  const dark = ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 128;
  const radius = StyleSheet.flatten(style)?.borderRadius;
  return (
    <View style={[style, styles.clip]}>
      <BlurView
        intensity={intensity}
        tint={dark ? 'dark' : 'light'}
        experimentalBlurMethod="dimezisBlurView"
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.edge,
          { backgroundColor: fill, borderColor: theme.glassEdge, borderRadius: radius },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' }, edge: { borderWidth: StyleSheet.hairlineWidth * 2 } });
