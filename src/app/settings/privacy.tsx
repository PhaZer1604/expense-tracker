import { View } from 'react-native';

import { GlassSurface } from '@/components/glass';
import { Screen, ScreenHeader } from '@/components/screen';
import { Text } from '@/components/ui/text';

const SECTIONS: { title: string; body: string }[] = [
  {
    title: 'What EXP stores',
    body: 'The accounts, balances, transactions, categories, labels and preferences you enter. Accounts are identified only by the name you choose. EXP never asks for account numbers, card numbers or identity documents.',
  },
  {
    title: 'Where it is stored',
    body: 'Only on this device, in the app’s private storage. The offline edition makes no network requests, has no analytics or advertising SDKs and does not track you. App data is excluded from Android cloud backups.',
  },
  {
    title: 'Your control',
    body: 'Export everything as a CSV file at any time (Settings → Export data). Erase everything permanently with Settings → Erase all data. Uninstalling the app also removes the data.',
  },
  {
    title: 'Keeping it safe',
    body: 'Protect your device with a screen lock: anyone who can unlock your phone can open the app. Encryption of the local database is planned for an upcoming release.',
  },
  {
    title: 'Online features (coming later)',
    body: 'Splitting expenses with other people will require an account and will store only the data needed for splitting. You will be asked for consent and shown a full privacy policy before any data leaves your device.',
  },
];

export default function Privacy() {
  return (
    <Screen header={<ScreenHeader back title="Privacy" />}>
      {SECTIONS.map((s) => (
        <GlassSurface key={s.title} className="gap-1.5 p-4">
          <Text className="text-foreground font-semibold text-base">{s.title}</Text>
          <Text className="text-muted-foreground text-sm leading-5">{s.body}</Text>
        </GlassSurface>
      ))}
      <View className="h-2" />
    </Screen>
  );
}
