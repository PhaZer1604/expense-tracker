import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Divider, ListRow } from '@/components/controls';
import { GlassSurface } from '@/components/glass';
import { Screen, ScreenHeader } from '@/components/screen';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { CURRENCIES, currencySymbol } from '@/lib/money';
import { useApp } from '@/providers/app-provider';

export default function CurrencyStep() {
  const { palette } = useApp();
  const [currency, setCurrency] = useState('INR');

  return (
    <Screen
      header={<ScreenHeader back title="Currency" subtitle="Step 1 of 2 · All accounts use one currency" />}
      overlay={
        <View className="px-5 pb-8 pt-2">
          <Button
            size="lg"
            className="rounded-2xl"
            onPress={() => router.push({ pathname: '/onboarding/balances', params: { currency } })}
          >
            <ButtonText>Continue</ButtonText>
          </Button>
        </View>
      }
    >
      <GlassSurface>
        {CURRENCIES.map((c, i) => (
          <View key={c.code}>
            {i > 0 ? <Divider /> : null}
            <ListRow
              title={c.name}
              subtitle={c.code}
              onPress={() => setCurrency(c.code)}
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
