import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Segmented } from '@/components/controls';
import { GlassSurface } from '@/components/glass';
import { Screen, ScreenHeader, SectionTitle } from '@/components/screen';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import type { ThemeMode } from '@/db/types';
import { useApp } from '@/providers/app-provider';
import { ACCENTS } from '@/theme/presets';

export default function Appearance() {
  const { theme, setTheme, resolvedMode, palette } = useApp();

  return (
    <Screen header={<ScreenHeader back title="Appearance" />}>
      <SectionTitle>Mode</SectionTitle>
      <Segmented<ThemeMode>
        value={theme.mode}
        onChange={(mode) => setTheme({ mode })}
        options={[
          { value: 'dark', label: 'Dark' },
          { value: 'light', label: 'Light' },
          { value: 'system', label: 'System' },
        ]}
      />

      <SectionTitle>Accent</SectionTitle>
      <GlassSurface className="flex-row flex-wrap justify-between gap-y-4 p-4">
        {ACCENTS.map((a) => {
          const active = a.id === theme.accent;
          const [r, g, b] = a.primary[resolvedMode].split(' ');
          return (
            <Pressable
              key={a.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${a.name} accent`}
              onPress={() => setTheme({ accent: a.id })}
              className="w-[30%] items-center gap-2"
            >
              <View
                style={{ backgroundColor: `rgb(${r}, ${g}, ${b})`, borderColor: active ? palette.foreground : 'transparent' }}
                className="h-14 w-14 items-center justify-center overflow-hidden rounded-full border-2"
              >
                {active ? <Check size={22} color="#fff" strokeWidth={3} /> : null}
              </View>
              <Text className={`text-sm ${active ? 'text-foreground font-semibold' : 'text-muted-foreground'}`}>{a.name}</Text>
            </Pressable>
          );
        })}
      </GlassSurface>

      <SectionTitle>Effects</SectionTitle>
      <GlassSurface className="flex-row items-center gap-3 p-4">
        <View className="flex-1">
          <Text className="text-foreground text-base">Frosted glass</Text>
          <Text className="text-muted-foreground text-xs">Blurs what scrolls behind the tab bar. Turn off for solid surfaces and better battery life on older devices.</Text>
        </View>
        <Switch value={theme.glass} onValueChange={(glass) => setTheme({ glass })} trackColor={{ false: palette.muted, true: palette.primary }} thumbColor="#fff" accessibilityLabel="Frosted glass" />
      </GlassSurface>

      <Text className="text-muted-foreground text-xs text-center">Theme preferences will sync to your account once online features arrive.</Text>
    </Screen>
  );
}
