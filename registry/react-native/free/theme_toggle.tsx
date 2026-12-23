// ---nihi
// title: Theme Toggle
// description: A sun that slides behind a shadow and becomes a moon, for switching between light and dark.
// category: buttons
// tags: dark mode, light mode, theme, sun, moon, switch, appearance
// use: Settings or a toolbar where people pick light or dark.
// avoid: You also offer "match the system". Use Spring Radio Group with three choices.
// keys: Enter or Space = Switches the theme
// motion: The rays pull in while a shadow slides over the disc.
// ---

import { useId } from 'react';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, Defs, Mask, Path, Rect } from 'react-native-svg';

import { useNiHiTheme } from '../theme/nihi_theme';
import { Pressable } from './pressable';
import { useSpring } from './spring_builder';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

export interface ThemeToggleProps {
  /** Whether the moon is shown. */
  dark: boolean;
  /** Called with the requested value. */
  onValueChange: (dark: boolean) => void;
  /** Read by screen readers. */
  accessibilityLabel?: string;
  /** Diameter. Keep it at 44 or more. */
  size?: number;
}

/**
 * A button that morphs between a sun and a moon.
 *
 * ```tsx
 * <ThemeToggle dark={scheme === 'dark'} onValueChange={(dark) => setScheme(dark ? 'dark' : 'light')} />
 * ```
 */
export function ThemeToggle({ dark, onValueChange, accessibilityLabel = 'Dark mode', size = 48 }: ThemeToggleProps) {
  const theme = useNiHiTheme();
  const t = useSpring(dark ? 1 : 0, { spring: theme.bouncy });
  const mask = `nihi-sky-${useId().replace(/:/g, '')}`;
  const unit = size / 48;
  const c = size / 2;

  const disc = useAnimatedProps(() => ({ r: Math.max(0, (5.5 + 4 * t.value) * unit) }));
  const shade = useAnimatedProps(() => ({
    cx: c + (20 - 14.5 * t.value) * unit,
    cy: c + (-14 + 9.5 * t.value) * unit,
  }));
  const rays = useAnimatedProps(() => {
    const shown = Math.min(1, Math.max(0, 1 - t.value));
    let d = '';
    if (shown > 0) {
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4 + t.value;
        const inner = 9.5 * unit;
        const outer = (9.5 + 2.8 * shown) * unit;
        d += `M${c + Math.cos(angle) * inner} ${c + Math.sin(angle) * inner}L${c + Math.cos(angle) * outer} ${c + Math.sin(angle) * outer}`;
      }
    }
    return { d: d || 'M0 0', strokeOpacity: shown };
  });

  return (
    <Pressable
      onPress={() => onValueChange(!dark)}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="togglebutton"
      accessibilityState={{ checked: dark }}
      radius={size / 2}
      scale={0.88}
      haptics
    >
      <Svg width={size} height={size}>
        <Defs>
          <Mask id={mask} maskUnits="userSpaceOnUse" x={0} y={0} width={size} height={size}>
            <Rect x={0} y={0} width={size} height={size} fill="#FFFFFF" />
            <AnimatedCircle r={8 * unit} fill="#000000" animatedProps={shade} />
          </Mask>
        </Defs>
        <Circle cx={c} cy={c} r={c} fill={theme.fill} />
        <AnimatedCircle cx={c} cy={c} fill={theme.onSurface} mask={`url(#${mask})`} animatedProps={disc} />
        <AnimatedPath
          stroke={theme.onSurface}
          strokeWidth={2 * unit}
          strokeLinecap="round"
          fill="none"
          animatedProps={rays}
        />
      </Svg>
    </Pressable>
  );
}
