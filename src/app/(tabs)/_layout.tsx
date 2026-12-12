import { Tabs } from "expo-router";
import type { BottomTabBarProps } from "expo-router/tabs";
import {
  ChartPie,
  House,
  List,
  Settings,
  type LucideIcon,
} from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Card } from "@/components/surface";
import { Text } from "@/components/ui/text";
import { useApp } from "@/providers/app-provider";

const TAB_ICONS: Record<string, LucideIcon> = {
  index: House,
  transactions: List,
  analytics: ChartPie,
  settings: Settings,
};

/** Floating tab bar. */
function FloatingTabBar({
  state,
  descriptors,
  navigateToTab,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useApp();

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 16,
        right: 16,
        bottom: Math.max(insets.bottom, 12),
      }}
    >
      <Card radius={28} className="flex-row px-2 py-2">
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label =
            typeof options.title === "string" ? options.title : route.name;
          const Icon = TAB_ICONS[route.name] ?? House;
          const onPress = () => {
            if (!focused) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={onPress}
              className={`flex-1 items-center gap-1 rounded-3xl py-2 ${focused ? "bg-primary/20" : ""}`}
            >
              <Icon
                size={22}
                color={focused ? palette.primary : palette.muted}
                strokeWidth={focused ? 2.4 : 2}
              />
              <Text
                className={`text-[11px] ${focused ? "text-primary font-semibold" : "text-muted-foreground"}`}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </Card>
    </View>
  );
}

export default function TabsLayout() {
  const { palette } = useApp();
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: palette.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="transactions" options={{ title: "Activity" }} />
      <Tabs.Screen name="analytics" options={{ title: "Insights" }} />
      <Tabs.Screen name="settings" options={{ title: "Settings" }} />
    </Tabs>
  );
}
