import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { View } from 'react-native';

import { Divider, ListRow } from '@/components/controls';
import { errorMessage, useNotify } from '@/components/feedback';
import { GlassSurface } from '@/components/glass';
import { Screen, ScreenHeader } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { setCurrency } from '@/db/repos/settings';
import { CURRENCIES, currencySymbol } from '@/lib/money';
import { useApp } from '@/providers/app-provider';

export default function CurrencySettings() {
  const { currency, palette } = useApp();
  const notify = useNotify();

  const choose = async (code: string) => {
    try {
      await setCurrency(code);
      router.back();
    } catch (e) {
      notify('Could not change currency', errorMessage(e), 'error');
    }
  };

  return (
    <Screen header={<ScreenHeader back title="Currency" subtitle="Can only be changed before your first transaction" />}>
      <GlassSurface>
        {CURRENCIES.map((c, i) => (
          <View key={c.code}>
            {i > 0 ? <Divider /> : null}
            <ListRow
              title={c.name}
              subtitle={c.code}
              onPress={() => choose(c.code)}
              left={
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-foreground/10">
                  <Text className="text-foreground font-semibold">{currencySymbol(c.code)}</Text>
                </View>
              }
              right={c.code === currency ? <Check size={20} color={palette.primaryText} /> : null}
            />
          </View>
        ))}
      </GlassSurface>
    </Screen>
  );
}
