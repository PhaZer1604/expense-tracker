import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { currentMonth, isSameMonth, monthLabel, shiftMonth, type MonthRef } from '@/lib/dates';
import { useApp } from '@/providers/app-provider';

export function MonthSwitcher({ value, onChange }: { value: MonthRef; onChange: (m: MonthRef) => void }) {
  const { palette } = useApp();
  const atCurrent = isSameMonth(value, currentMonth());
  return (
    <View className="flex-row items-center justify-between rounded-full bg-foreground/10 p-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous month"
        onPress={() => onChange(shiftMonth(value, -1))}
        className="h-9 w-9 items-center justify-center rounded-full active:bg-foreground/10"
      >
        <ChevronLeft size={20} color={palette.foreground} />
      </Pressable>
      <Text className="text-foreground font-semibold">{monthLabel(value)}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next month"
        disabled={atCurrent}
        onPress={() => onChange(shiftMonth(value, 1))}
        className={`h-9 w-9 items-center justify-center rounded-full active:bg-foreground/10 ${atCurrent ? 'opacity-30' : ''}`}
      >
        <ChevronRight size={20} color={palette.foreground} />
      </Pressable>
    </View>
  );
}
