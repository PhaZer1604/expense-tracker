import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useApp } from '@/providers/app-provider';

const liquidGlass = Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

export function Backdrop({ children }: { children: ReactNode }) {
  const { palette } = useApp();
  return <View style={{ flex: 1, backgroundColor: palette.background }}>{children}</View>;
}

interface GlassSurfaceProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Tailwind classes for the inner content container (padding, gap, layout). */
  className?: string;
  radius?: number;
  blur?: boolean;
}

export function GlassSurface({ children, style, className, radius = 22, blur }: GlassSurfaceProps) {
  const { theme, palette, resolvedMode } = useApp();
  const shape: ViewStyle = { borderRadius: radius, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: palette.border };
  const content = <View className={className}>{children}</View>;

  if (!theme.glass || !blur) {
    return <View style={[shape, { backgroundColor: theme.glass ? palette.glassFill : palette.solidFill }, style]}>{content}</View>;
  }

  if (liquidGlass) {
    return (
      <GlassView glassEffectStyle="regular" colorScheme={resolvedMode} style={[shape, style]}>
        {content}
      </GlassView>
    );
  }

  return (
    <View style={[shape, style]}>
      <BlurView intensity={60} tint={resolvedMode === 'dark' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.glassFill }]} />
      {content}
    </View>
  );
}
