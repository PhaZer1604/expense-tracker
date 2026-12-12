import { Check, Plus } from "lucide-react-native";
import type { ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";

import { Text } from "@/components/ui/text";
import { withAlpha } from "@/lib/color";
import { AppIcon } from "@/lib/icons";
import { useApp } from "@/providers/app-provider";

/** Pill-shaped segmented control. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <View
      className="flex-row rounded-full bg-foreground/10 p-1"
      accessibilityRole="tablist"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            className={`flex-1 items-center rounded-full py-2 ${active ? "bg-primary" : ""}`}
          >
            <Text
              className={`text-sm font-semibold ${active ? "text-primary-foreground" : "text-foreground"}`}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Selectable chip with an optional icon and color dot. */
export function Chip({
  label,
  selected,
  onPress,
  icon,
  color,
  muted,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: string;
  color?: string;
  muted?: boolean;
}) {
  const { palette } = useApp();
  // Selected category chips (icon + colour) fill with that colour.
  const fill = selected && icon && color ? color : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={fill ? { backgroundColor: fill, borderColor: fill } : undefined}
      className={`flex-row items-center gap-1.5 rounded-full border px-3 py-2 ${
        selected
          ? "border-primary bg-primary/20"
          : "border-foreground/10 bg-foreground/5"
      } ${muted ? "opacity-60" : ""}`}
    >
      {icon ? (
        <AppIcon
          name={icon}
          size={15}
          color={
            fill
              ? "#fff"
              : selected
                ? palette.primary
                : (color ?? palette.foreground)
          }
        />
      ) : null}
      {!icon && color ? (
        <View
          style={{ backgroundColor: color }}
          className="h-2.5 w-2.5 rounded-full"
        />
      ) : null}
      <Text
        className={`text-sm ${fill ? "text-white font-semibold" : selected ? "text-primary font-semibold" : "text-foreground"}`}
      >
        {label}
      </Text>
      {selected && !icon && !color ? (
        <Check size={14} color={palette.primary} />
      ) : null}
    </Pressable>
  );
}

export function AddChip({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const { palette } = useApp();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-1 rounded-full border border-dashed border-foreground/30 px-3 py-2"
    >
      <Plus size={14} color={palette.muted} />
      <Text className="text-sm text-muted-foreground">{label}</Text>
    </Pressable>
  );
}

export function ChipRow({
  children,
  wrap = true,
}: {
  children: ReactNode;
  wrap?: boolean;
}) {
  if (wrap) return <View className="flex-row flex-wrap gap-2">{children}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8 }}
    >
      {children}
    </ScrollView>
  );
}

/** Labelled text field for forms. */
export function Field({
  label,
  hint,
  error,
  prefix,
  ...input
}: TextInputProps & {
  label: string;
  hint?: string;
  error?: string | null;
  prefix?: string;
}) {
  const { palette } = useApp();
  return (
    <View className="gap-1.5">
      <Text className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
        {label}
      </Text>
      <View
        className={`flex-row items-center rounded-2xl border px-4 ${error ? "border-destructive" : "border-foreground/10"} bg-foreground/5`}
      >
        {prefix ? (
          <Text className="text-muted-foreground mr-1 text-base">{prefix}</Text>
        ) : null}
        <TextInput
          placeholderTextColor={palette.muted}
          style={{
            color: palette.foreground,
            fontFamily: palette.font,
            flex: 1,
            paddingVertical: 12,
            fontSize: 16,
          }}
          accessibilityLabel={label}
          {...input}
        />
      </View>
      {error ? (
        <Text className="text-destructive text-xs">{error}</Text>
      ) : hint ? (
        <Text className="text-muted-foreground text-xs">{hint}</Text>
      ) : null}
    </View>
  );
}

/** Grid of selectable icons. */
export function IconGrid({
  icons,
  value,
  onChange,
  color,
}: {
  icons: readonly string[];
  value: string;
  onChange: (k: string) => void;
  color?: string;
}) {
  const { palette } = useApp();
  return (
    <View className="flex-row flex-wrap gap-2">
      {icons.map((key) => {
        const active = key === value;
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={`Icon ${key}`}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(key)}
            className={`h-12 w-12 items-center justify-center rounded-2xl border ${
              active
                ? "border-primary bg-primary/20"
                : "border-foreground/10 bg-foreground/5"
            }`}
          >
            <AppIcon
              name={key}
              size={22}
              color={active ? palette.primary : (color ?? palette.foreground)}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

export function ColorSwatches({
  colors,
  value,
  onChange,
}: {
  colors: string[];
  value: string;
  onChange: (c: string) => void;
}) {
  const { palette } = useApp();
  return (
    <View className="flex-row flex-wrap gap-3">
      {colors.map((c) => (
        <Pressable
          key={c}
          accessibilityRole="button"
          accessibilityLabel={`Color ${c}`}
          accessibilityState={{ selected: c === value }}
          onPress={() => onChange(c)}
          style={{ backgroundColor: c }}
          className="h-9 w-9 items-center justify-center rounded-full"
        >
          {c === value ? <Check size={18} color="#fff" /> : null}
        </Pressable>
      ))}
      {colors.includes(value) ? null : (
        <View
          style={{ backgroundColor: value, borderColor: palette.foreground }}
          className="h-9 w-9 rounded-full border-2"
        />
      )}
    </View>
  );
}

/** Round tinted icon badge used in rows and cards. */
export function IconBadge({
  icon,
  color,
  size = 40,
}: {
  icon: string | null | undefined;
  color: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2.6,
        backgroundColor: withAlpha(color, 0.18),
      }}
      className="items-center justify-center"
    >
      <AppIcon name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

/** Settings-style tappable row. */
export function ListRow({
  title,
  subtitle,
  left,
  right,
  onPress,
}: {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="flex-row items-center gap-3 px-4 py-3.5 active:bg-foreground/5"
    >
      {left}
      <View className="flex-1">
        <Text className="text-foreground text-base">{title}</Text>
        {subtitle ? (
          <Text className="text-muted-foreground text-xs mt-0.5">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </Pressable>
  );
}

export function Divider() {
  return <View className="h-px bg-foreground/10 mx-4" />;
}
