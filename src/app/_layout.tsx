import '@/global.css';

import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { BOTTOM_PANEL_OPTIONS } from '@/components/bottom-panel';
import { AppProvider, useApp } from '@/providers/app-provider';

const isWeb = Platform.OS === 'web';

function RootNavigator() {
  const { ready, settings, palette } = useApp();
  if (!ready) return null;
  const onboarded = settings.onboardingComplete;

  // Every route must be declared in exactly one guard group; an undeclared
  // route would be reachable on every platform.
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.background } }}>
      {/* Web: offline features are not available — only the login page. */}
      <Stack.Protected guard={isWeb}>
        <Stack.Screen name="login" />
      </Stack.Protected>

      <Stack.Protected guard={!isWeb && !onboarded}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>

      <Stack.Protected guard={!isWeb && onboarded}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="transaction/new" options={BOTTOM_PANEL_OPTIONS} dangerouslySingular />
        <Stack.Screen name="transaction/[id]" options={BOTTOM_PANEL_OPTIONS} dangerouslySingular />
        <Stack.Screen name="accounts/index" />
        <Stack.Screen name="accounts/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="accounts/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="categories/index" />
        <Stack.Screen name="categories/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="labels/index" />
        <Stack.Screen name="settings/appearance" />
        <Stack.Screen name="settings/currency" />
        <Stack.Screen name="settings/privacy" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <RootNavigator />
    </AppProvider>
  );
}
