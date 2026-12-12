import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Calendar, Clock } from 'lucide-react-native';
import { Platform, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { dateLabel, timeLabel } from '@/lib/dates';
import { useApp } from '@/providers/app-provider';

/** Changes only the picked part (date or time-of-day), keeping the other. */
function merge(original: number, picked: Date, mode: 'date' | 'time') {
  const d = new Date(original);
  if (mode === 'date') d.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
  else d.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
  return d.getTime();
}

export function DateField({
  value,
  onChange,
  mode = 'date',
  label,
}: {
  value: number;
  onChange: (ms: number) => void;
  mode?: 'date' | 'time';
  label?: string;
}) {
  const { palette, resolvedMode } = useApp();
  const Icon = mode === 'date' ? Calendar : Clock;
  const shown = mode === 'date' ? dateLabel(value) : timeLabel(value);
  const maximumDate = mode === 'date' ? new Date() : undefined;

  return (
    <View className="gap-1.5">
      {label ? <Text className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">{label}</Text> : null}
      {Platform.OS === 'ios' ? (
        <View className="flex-row items-center justify-between rounded-2xl border border-foreground/10 bg-foreground/5 px-4 py-2">
          <Icon size={18} color={palette.muted} />
          <DateTimePicker
            value={new Date(value)}
            mode={mode}
            display="compact"
            maximumDate={maximumDate}
            themeVariant={resolvedMode}
            accentColor={palette.primary}
            onValueChange={(_, d) => onChange(merge(value, d, mode))}
          />
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${shown}`}
          onPress={() =>
            DateTimePickerAndroid.open({
              value: new Date(value),
              mode,
              maximumDate,
              onValueChange: (_, d) => onChange(merge(value, d, mode)),
            })
          }
          className="flex-row items-center gap-3 rounded-2xl border border-foreground/10 bg-foreground/5 px-4 py-3.5"
        >
          <Icon size={18} color={palette.muted} />
          <Text className="text-foreground text-base">{shown}</Text>
        </Pressable>
      )}
    </View>
  );
}
