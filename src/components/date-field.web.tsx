import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { dateLabel, timeLabel } from '@/lib/dates';

/** Web stub: the offline forms are not reachable on web (login only). */
export function DateField({ label, value, mode = 'date' }: { label: string; value: number; onChange: (ms: number) => void; mode?: 'date' | 'time' }) {
  return (
    <View className="gap-1.5">
      <Text className="text-muted-foreground text-xs">{label}</Text>
      <Text className="text-foreground">{mode === 'date' ? dateLabel(value) : timeLabel(value)}</Text>
    </View>
  );
}
