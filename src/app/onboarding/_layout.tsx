import { Stack } from 'expo-router';

import { useApp } from '@/providers/app-provider';

export default function OnboardingLayout() {
  const { palette } = useApp();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.background } }} />;
}
