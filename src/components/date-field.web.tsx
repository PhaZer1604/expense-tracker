import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { dateLabel } from '@/lib/dates';

/** Web stub: the offline forms are not reachable on web (login only). */
export function DateField({ label, value }: { label: string; value: number; onChange: (ms: number) => void }) {
  return (
    <View className="gap-1.5">
      <Text className="text-muted-foreground text-xs">{label}</Text>
      <Text className="text-foreground">{dateLabel(value)}</Text>
    </View>
  );
}
