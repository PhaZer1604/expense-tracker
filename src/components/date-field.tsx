import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Calendar } from 'lucide-react-native';
import { Platform, Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { dateLabel } from '@/lib/dates';
import { useApp } from '@/providers/app-provider';

/** Keeps the original time-of-day when only the date changes. */
function withDate(original: number, picked: Date) {
  const d = new Date(original);
  d.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
  return d.getTime();
}

export function DateField({ label, value, onChange }: { label: string; value: number; onChange: (ms: number) => void }) {
  const { palette, resolvedMode } = useApp();

  return (
    <View className="gap-1.5">
      <Text className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">{label}</Text>
      {Platform.OS === 'ios' ? (
        <View className="flex-row items-center justify-between rounded-2xl border border-foreground/10 bg-foreground/5 px-4 py-2">
          <Calendar size={18} color={palette.muted} />
          <DateTimePicker
            value={new Date(value)}
            mode="date"
            display="compact"
            maximumDate={new Date()}
            themeVariant={resolvedMode}
            accentColor={palette.primary}
            onValueChange={(_, d) => onChange(withDate(value, d))}
          />
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${dateLabel(value)}`}
          onPress={() =>
            DateTimePickerAndroid.open({
              value: new Date(value),
              mode: 'date',
              maximumDate: new Date(),
              onValueChange: (_, d) => onChange(withDate(value, d)),
            })
          }
          className="flex-row items-center gap-3 rounded-2xl border border-foreground/10 bg-foreground/5 px-4 py-3.5"
        >
          <Calendar size={18} color={palette.muted} />
          <Text className="text-foreground text-base">{dateLabel(value)}</Text>
        </Pressable>
      )}
    </View>
  );
}
