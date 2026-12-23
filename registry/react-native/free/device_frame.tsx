// ---nihi
// title: Device Frame
// description: A phone with a metal rim, glass glare and a dynamic island, wrapped around any screen for showcases and onboarding.
// category: display
// tags: mockup, phone, device, frame, bezel, showcase, onboarding, marketing, preview, iphone
// use: App previews in onboarding, a landing screen or a "what's new" sheet.
// avoid: The screen is the app itself. A frame inside a phone looks odd.
// a11y: The frame is decoration. Only the screen inside is read.
// motion: None. It is still, and the screen inside moves as it likes.
// ---

import { useId, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

/** The screen canvas, in points. */
const SCREEN = { width: 390, height: 844 };

/** Mixes two #RRGGBB colors, like Color.lerp. */
function mix(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t));
  return `rgb(${out.join(', ')})`;
}

export interface DeviceFrameProps {
  /** What is on the phone's screen. It gets a 390 by 844 point canvas, scaled to fit. */
  screen: ReactNode;
  /** Width of the phone. It is about twice as tall. */
  width?: number;
  /** Color of the metal rim, as #RRGGBB. */
  color?: string;
  /** Whether light glances off the glass. */
  glare?: boolean;
}

/**
 * Shows `screen` inside a drawn phone.
 *
 * ```tsx
 * <DeviceFrame width={240} screen={<HomeScreen />} />
 * ```
 */
export function DeviceFrame({ screen, width = 260, color = '#2B2D33', glare = true }: DeviceFrameProps) {
  const rim = width * 0.035;
  const screenWidth = width - rim * 2;
  const screenHeight = (screenWidth * SCREEN.height) / SCREEN.width;
  const height = screenHeight + rim * 2;
  const radius = width * 0.16;
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const inner = { left: rim, top: rim, width: screenWidth, height: screenHeight, borderRadius: radius - rim };

  return (
    <View style={{ width, height }}>
      {/* Metal rim, lighter at the edges. */}
      <View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[StyleSheet.absoluteFill, { borderRadius: radius, boxShadow: '0px 18px 30px rgba(0, 0, 0, 0.25)' }]}
      >
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={`rim${id}`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset={0} stopColor={mix(color, '#FFFFFF', 0.35)} />
              <Stop offset={0.08} stopColor={color} />
              <Stop offset={0.5} stopColor={mix(color, '#000000', 0.3)} />
              <Stop offset={0.92} stopColor={color} />
              <Stop offset={1} stopColor={mix(color, '#FFFFFF', 0.25)} />
            </LinearGradient>
          </Defs>
          <Rect width={width} height={height} rx={radius} fill={`url(#rim${id})`} />
        </Svg>
      </View>
      {/* Side buttons. */}
      {(
        [
          [0.2, 0.06, true],
          [0.28, 0.1, true],
          [0.4, 0.1, true],
          [0.3, 0.14, false],
        ] as const
      ).map(([top, length, left]) => (
        <View
          key={top}
          style={{
            position: 'absolute',
            top: height * top,
            height: height * length,
            width: 3,
            [left ? 'left' : 'right']: -1.5,
            borderRadius: 2,
            backgroundColor: mix(color, '#000000', 0.2),
          }}
        />
      ))}
      {/* The screen. */}
      <View style={[styles.screen, inner]}>
        <View
          style={{
            width: SCREEN.width,
            height: SCREEN.height,
            transformOrigin: 'left top',
            transform: [{ scale: screenWidth / SCREEN.width }],
          }}
        >
          {screen}
        </View>
      </View>
      {/* Dynamic island. */}
      <View
        style={{
          position: 'absolute',
          top: rim + screenWidth * 0.03,
          left: (width - screenWidth * 0.32) / 2,
          width: screenWidth * 0.32,
          height: screenWidth * 0.09,
          borderRadius: screenWidth,
          backgroundColor: '#000000',
        }}
      />
      {glare && (
        <View pointerEvents="none" style={[styles.glare, inner]}>
          <Svg width={screenWidth} height={screenHeight}>
            <Defs>
              {/* From Alignment(-1, -1) to Alignment(0.2, 0.3). */}
              <LinearGradient id={`glare${id}`} x1="0" y1="0" x2="0.6" y2="0.65">
                <Stop offset={0} stopColor="#FFFFFF" stopOpacity={0.15} />
                <Stop offset={1} stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width={screenWidth} height={screenHeight} fill={`url(#glare${id})`} />
          </Svg>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { position: 'absolute', overflow: 'hidden', backgroundColor: '#000000' },
  glare: { position: 'absolute', overflow: 'hidden' },
});
