import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { VariableContextProvider } from "nativewind";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";

import { GluestackUIProvider } from "@/components/ui/gluestack-ui-provider";
import { isDatabaseSupported } from "@/db/client";
import {
  getAppSettings,
  saveTheme,
  type AppSettings,
} from "@/db/repos/settings";
import { DEFAULT_THEME, type ThemeSettings } from "@/db/types";
import { useQuery } from "@/hooks/use-query";
import {
  FONT_FAMILIES,
  themePalette,
  themeVariables,
  type ResolvedMode,
  type ThemePalette,
} from "@/theme/presets";

SplashScreen.preventAutoHideAsync().catch(() => {});

interface AppContextValue {
  /** True once settings are loaded (always true on web). */
  ready: boolean;
  error: Error | null;
  settings: AppSettings;
  currency: string;
  theme: ThemeSettings;
  resolvedMode: ResolvedMode;
  palette: ThemePalette;
  setTheme: (patch: Partial<ThemeSettings>) => Promise<void>;
}

const WEB_SETTINGS: AppSettings = {
  currency: null,
  onboardingComplete: false,
  theme: DEFAULT_THEME,
};

const AppContext = createContext<AppContextValue | null>(null);

async function loadSettings(): Promise<AppSettings> {
  return isDatabaseSupported ? getAppSettings() : WEB_SETTINGS;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { data, error } = useQuery("app-settings", loadSettings);

  const settings = data ?? WEB_SETTINGS;
  const theme = settings.theme;
  // A font that fails to load falls back to the system font, so it never blocks startup.
  const [fontsLoaded, fontError] = useFonts(FONT_FAMILIES);
  const ready =
    (data !== undefined || error !== null) &&
    (fontsLoaded || fontError !== null);

  const palette = useMemo(() => themePalette(theme), [theme]);
  const variables = useMemo(() => themeVariables(theme), [theme]);
  // The background base decides dark or light.
  const resolvedMode: ResolvedMode = palette.mode;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  const setTheme = useCallback(
    async (patch: Partial<ThemeSettings>) => {
      await saveTheme({ ...theme, ...patch });
    },
    [theme],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      error,
      settings,
      currency: settings.currency ?? "INR",
      theme,
      resolvedMode,
      palette,
      setTheme,
    }),
    [ready, error, settings, theme, resolvedMode, palette, setTheme],
  );

  return (
    <AppContext value={value}>
      {/* Outside GluestackUIProvider, so the dialogs and toasts it renders get the theme too. */}
      <VariableContextProvider value={variables}>
        <GluestackUIProvider
          mode={resolvedMode}
          style={{ backgroundColor: palette.background }}
        >
          <StatusBar style={resolvedMode === "dark" ? "light" : "dark"} />
          {children}
        </GluestackUIProvider>
      </VariableContextProvider>
    </AppContext>
  );
}

export function useApp(): AppContextValue {
  const ctx = use(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
