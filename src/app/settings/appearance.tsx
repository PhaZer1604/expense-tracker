import { Check } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { Screen, ScreenHeader, SectionTitle } from "@/components/screen";
import { Card } from "@/components/surface";
import { Text } from "@/components/ui/text";
import { useApp } from "@/providers/app-provider";
import { ACCENTS, BASES, FONTS, rgb } from "@/theme/presets";

export default function Appearance() {
  const { theme, setTheme, resolvedMode, palette } = useApp();

  return (
    <Screen header={<ScreenHeader back title="Appearance" />}>
      <SectionTitle>Accent color</SectionTitle>
      <Card className="flex-row flex-wrap justify-between gap-y-4 p-4">
        {ACCENTS.map((a) => {
          const active = a.id === theme.accent;
          return (
            <Choice
              key={a.id}
              label={a.name}
              a11y={`${a.name} accent`}
              active={active}
              onPress={() => setTheme({ accent: a.id })}
            >
              <View
                style={{
                  backgroundColor: rgb(a.color[resolvedMode]),
                  borderColor: active ? palette.foreground : "transparent",
                }}
                className="h-14 w-14 items-center justify-center rounded-full border-2"
              >
                {active ? (
                  <Check
                    size={22}
                    color={rgb(a.on[resolvedMode])}
                    strokeWidth={3}
                  />
                ) : null}
              </View>
            </Choice>
          );
        })}
      </Card>

      <SectionTitle>Background</SectionTitle>
      <Card className="flex-row flex-wrap justify-between gap-y-4 p-4">
        {BASES.map((b) => {
          const active = b.id === theme.base;
          return (
            <Choice
              key={b.id}
              label={b.name}
              a11y={`${b.name} background`}
              active={active}
              onPress={() => setTheme({ base: b.id })}
            >
              <View
                style={{
                  backgroundColor: rgb(b.background),
                  borderColor: active ? palette.foreground : rgb(b.border),
                }}
                className="h-14 w-20 justify-end rounded-xl border-2 p-1.5"
              >
                <View
                  style={{ backgroundColor: rgb(b.card) }}
                  className="h-5 flex-row items-center justify-between rounded-md px-1.5"
                >
                  <View
                    style={{ backgroundColor: rgb(b.mutedForeground) }}
                    className="h-1 w-6 rounded-full"
                  />
                  <View
                    style={{ backgroundColor: palette.primary }}
                    className="h-2.5 w-2.5 rounded-full"
                  />
                </View>
              </View>
            </Choice>
          );
        })}
      </Card>

      <SectionTitle>Font</SectionTitle>
      <Card className="flex-row flex-wrap justify-between gap-y-4 p-4">
        {FONTS.map((f) => {
          const active = f.id === theme.font;
          return (
            <Choice
              key={f.id}
              label={f.name}
              a11y={`${f.name} font`}
              active={active}
              onPress={() => setTheme({ font: f.id })}
            >
              <View
                style={{
                  borderColor: active ? palette.foreground : "transparent",
                }}
                className="h-14 w-20 items-center justify-center rounded-xl border-2 bg-foreground/5"
              >
                <Text
                  style={{ fontFamily: f.family, fontSize: 24 }}
                  className="text-foreground"
                >
                  Aa
                </Text>
              </View>
            </Choice>
          );
        })}
      </Card>

      <Text className="text-muted-foreground text-xs text-center">
        Theme preferences will sync to your account once online features arrive.
      </Text>
    </Screen>
  );
}

function Choice({
  label,
  a11y,
  active,
  onPress,
  children,
}: {
  label: string;
  a11y: string;
  active: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      accessibilityLabel={a11y}
      onPress={onPress}
      className="w-[30%] items-center gap-2"
    >
      {children}
      <Text
        className={`text-sm ${active ? "text-foreground font-semibold" : "text-muted-foreground"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
