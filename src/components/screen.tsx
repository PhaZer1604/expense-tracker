import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { useApp } from '@/providers/app-provider';

import { Backdrop } from './surface';

export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return 96 + insets.bottom;
}

interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  bottomInset?: number;
  header?: ReactNode;
  overlay?: ReactNode;
  modal?: boolean;
}

export function Screen({ children, scroll = true, bottomInset = 0, header, overlay, modal }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const top = modal && Platform.OS === 'ios' ? 12 : insets.top + 8;
  const bottom = Math.max(insets.bottom, 16) + bottomInset;

  return (
    <Backdrop>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingTop: top }} className="px-5">
          {header}
        </View>
        {scroll ? (
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom, paddingTop: 8, gap: 16 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: bottom }}>{children}</View>
        )}
        {overlay}
      </KeyboardAvoidingView>
    </Backdrop>
  );
}

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
}

export function ScreenHeader({ title, subtitle, back, right }: ScreenHeaderProps) {
  const { palette } = useApp();
  return (
    <View className="flex-row items-center gap-3 pb-2 min-h-12">
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          className="h-10 w-10 items-center justify-center rounded-full bg-foreground/10"
        >
          <ChevronLeft size={22} color={palette.foreground} />
        </Pressable>
      ) : null}
      <View className="flex-1">
        <Heading size="xl" className="text-foreground">
          {title}
        </Heading>
        {subtitle ? <Text className="text-muted-foreground text-sm">{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between mt-2">
      <Text className="text-muted-foreground text-xs font-semibold uppercase tracking-widest">{children}</Text>
      {right}
    </View>
  );
}
