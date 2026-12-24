// ---nihi
// title: NiHi UI Theme
// description: Context holding the colors, radii, spring physics and haptics setting shared by every NiHi UI component.
// category: foundation
// tags: theme, tokens, colors, radius, spring, dark mode
// ---

import { createContext, useContext, type ReactElement, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

/**
 * An icon passed to a component, which picks its color and size. Draw it
 * with react-native-svg, or wrap any icon library:
 *
 * ```tsx
 * const Bookmark: NiHiIcon = ({ color, size }) => (
 *   <Ionicons name="bookmark-outline" color={color} size={size} />
 * );
 * ```
 */
export type NiHiIcon = (props: { color: string; size: number }) => ReactElement;

/** A spring for Reanimated's withSpring: the same physics as the Flutter widgets. */
export interface Spring {
  mass: number;
  stiffness: number;
  damping: number;
}

/**
 * Design tokens shared by every NiHi UI component. The names and values match
 * NiHiTheme in the Flutter version.
 *
 * Wrapping the app is optional: without a provider, components use
 * `nihiLight` or `nihiDark` from the system color scheme. Pass a changed copy
 * to restyle every component at once:
 *
 * ```tsx
 * <NiHiThemeProvider theme={withAccent(nihiLight, '#0F766E')}>
 *   <App />
 * </NiHiThemeProvider>
 * ```
 */
export interface NiHiTheme {
  /** Active fills: switch tracks, slider fills, primary emphasis. */
  accent: string;
  /** Content drawn on top of accent. Keep at least 4.5:1 contrast. */
  onAccent: string;
  /** Background of dialogs, sheets and cards. */
  surface: string;
  /** Primary text and icons drawn on surface. */
  onSurface: string;
  /** Secondary text on surface. Keep at least 4.5:1 contrast. */
  muted: string;
  /** Inactive control fills. Keep at least 3:1 contrast against surface. */
  track: string;
  /** Handle color while a control is inactive. */
  thumb: string;
  /** Laid over the page behind modal surfaces, including its opacity. */
  scrim: string;
  /** Shadow color of raised surfaces, including its opacity. */
  shadow: string;
  /** Destructive actions and errors. */
  danger: string;
  /** Finished and healthy states. */
  success: string;
  /** States that need attention. */
  warning: string;
  /** Chart colors in their fixed order. Assign from the first; don't shuffle. */
  series: string[];
  /** Quiet background of secondary buttons, fields and chips. */
  fill: string;
  /** Hairline around cards and between rows. */
  line: string;
  /** Corner radius for chips and other small elements. */
  radiusSmall: number;
  /** Corner radius for buttons and cards. */
  radiusMedium: number;
  /** Corner radius for dialogs and sheets. */
  radiusLarge: number;
  /** Fast with almost no overshoot. For direct responses to a touch. */
  snappy: Spring;
  /** Calm with almost no overshoot. For large surfaces travelling far. */
  smooth: Spring;
  /** Visible overshoot. For small elements and released stretches. */
  bouncy: Spring;
  /** Whether components give haptic feedback. Turn it off for kiosks or tests. */
  haptics: boolean;
  /**
   * Whether floating surfaces (toolbars, notifications, search bars) are
   * frosted glass that blurs the content behind them, instead of solid
   * surface. Off by default. Components that support it use NiHiGlass.
   */
  glass: boolean;
  /** Tint of a glass surface: surface, partly see-through. */
  glassTint: string;
  /** Bright hairline around a glass surface, like light catching its edge. */
  glassEdge: string;
}

const SPRINGS = {
  radiusSmall: 8,
  radiusMedium: 16,
  radiusLarge: 28,
  snappy: { mass: 1, stiffness: 520, damping: 38 },
  smooth: { mass: 1, stiffness: 260, damping: 30 },
  bouncy: { mass: 1, stiffness: 380, damping: 20 },
  haptics: true,
  glass: false,
};

/** Default tokens for light mode. */
export const nihiLight: NiHiTheme = {
  accent: '#16181D',
  onAccent: '#FFFFFF',
  surface: '#FFFFFF',
  onSurface: '#14171A',
  muted: '#59626B',
  track: '#868E96',
  thumb: '#FFFFFF',
  scrim: 'rgba(11, 13, 15, 0.5)',
  shadow: 'rgba(11, 13, 15, 0.2)',
  danger: '#C2271D',
  success: '#1A7440',
  warning: '#8A5800',
  series: ['#257DE0', '#F47230', '#00B894', '#F2A600', '#EE7FAC', '#008A17'],
  fill: 'rgba(20, 23, 26, 0.07)',
  line: 'rgba(20, 23, 26, 0.12)',
  glassTint: 'rgba(255, 255, 255, 0.62)',
  glassEdge: 'rgba(255, 255, 255, 0.6)',
  ...SPRINGS,
};

/** Default tokens for dark mode. */
export const nihiDark: NiHiTheme = {
  accent: '#F4F5F6',
  onAccent: '#16181D',
  surface: '#1C2024',
  onSurface: '#F2F4F5',
  muted: '#A3ACB5',
  track: '#7A838C',
  thumb: '#FFFFFF',
  scrim: 'rgba(0, 0, 0, 0.7)',
  shadow: 'rgba(0, 0, 0, 0.5)',
  danger: '#FF8E84',
  success: '#7BD79E',
  warning: '#F1BE52',
  series: ['#338CED', '#E76624', '#00A888', '#D28E05', '#E24D8B', '#0AAC23'],
  fill: 'rgba(242, 244, 245, 0.07)',
  line: 'rgba(242, 244, 245, 0.12)',
  glassTint: 'rgba(28, 32, 36, 0.62)',
  glassEdge: 'rgba(255, 255, 255, 0.2)',
  ...SPRINGS,
};

/** Relative luminance of a #RRGGBB color, from 0 (black) to 1 (white). */
function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

/**
 * White content on any #RRGGBB fill where white reaches 3:1, near black on
 * paler fills.
 *
 * ```ts
 * contentOn('#E8593B') // '#FFFFFF'
 * contentOn('#C6ADFF') // '#16181D'
 * ```
 */
export const contentOn = (fill: string) => (luminance(fill) > 0.3 ? '#16181D' : '#FFFFFF');

/** A copy of a theme with a new accent, and readable content on it. */
export const withAccent = (theme: NiHiTheme, accent: string): NiHiTheme => ({
  ...theme,
  accent,
  onAccent: contentOn(accent),
});

const NiHiThemeContext = createContext<NiHiTheme | null>(null);

/** Gives every NiHi UI component inside it these tokens. */
export function NiHiThemeProvider({ theme, children }: { theme: NiHiTheme; children: ReactNode }) {
  return <NiHiThemeContext.Provider value={theme}>{children}</NiHiThemeContext.Provider>;
}

/** The provided theme, or the default for the system color scheme. */
export function useNiHiTheme(): NiHiTheme {
  const provided = useContext(NiHiThemeContext);
  const scheme = useColorScheme();
  return provided ?? (scheme === 'dark' ? nihiDark : nihiLight);
}
