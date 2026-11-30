import { router } from 'expo-router';
import { ChartPie, ShieldCheck, Wallet } from 'lucide-react-native';
import { View } from 'react-native';

import { GlassSurface } from '@/components/glass';
import { Screen } from '@/components/screen';
import { Button, ButtonText } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { useApp } from '@/providers/app-provider';

export default function Welcome() {
  const { palette } = useApp();
  const points = [
    { Icon: Wallet, title: 'Cash, bank & cards', body: 'Track every account and keep balances up to date automatically.' },
    { Icon: ChartPie, title: 'See where it goes', body: 'Monthly breakdowns by category and subcategory.' },
    {
      Icon: ShieldCheck,
      title: 'Private by design',
      body: 'Your records are stored only on this device. No account, no tracking, no cloud backup.',
    },
  ];

  return (
    <Screen>
      <View className="items-center gap-3 pt-10 pb-4">
        <View className="h-20 w-20 items-center justify-center rounded-[28px] bg-primary">
          <Text className="text-primary-foreground text-4xl font-extrabold">E</Text>
        </View>
        <Heading size="4xl" className="text-foreground tracking-tight">
          EXP
        </Heading>
        <Text className="text-muted-foreground text-center text-base">Your money, clearly.</Text>
      </View>

      <GlassSurface className="gap-5 p-5">
        {points.map(({ Icon, title, body }) => (
          <View key={title} className="flex-row gap-4">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary/20">
              <Icon size={22} color={palette.primaryText} />
            </View>
            <View className="flex-1">
              <Text className="text-foreground font-semibold text-base">{title}</Text>
              <Text className="text-muted-foreground text-sm">{body}</Text>
            </View>
          </View>
        ))}
      </GlassSurface>

      <Text className="text-muted-foreground text-xs text-center px-4">
        By continuing you agree that EXP stores your financial records locally on this device. You can export or erase them at any time
        from Settings.
      </Text>

      <Button size="lg" className="rounded-2xl" onPress={() => router.push('/onboarding/currency')}>
        <ButtonText>Get started</ButtonText>
      </Button>
    </Screen>
  );
}
