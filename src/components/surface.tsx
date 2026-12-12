import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useApp } from '@/providers/app-provider';

export function Backdrop({ children }: { children: ReactNode }) {
  const { palette } = useApp();
  return <View style={{ flex: 1, backgroundColor: palette.background }}>{children}</View>;
}

interface CardProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Tailwind classes for the inner content container (padding, gap, layout). */
  className?: string;
  radius?: number;
}

/** Solid card surface in the background base's card color. */
export function Card({ children, style, className, radius = 22 }: CardProps) {
  const { palette } = useApp();
  return (
    <View
      style={[{ borderRadius: radius, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: palette.border, backgroundColor: palette.card }, style]}
    >
      <View className={className}>{children}</View>
    </View>
  );
}
