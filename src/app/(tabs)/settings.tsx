import { router, type Href } from 'expo-router';
import { ChevronRight, Download, FolderTree, Palette, ShieldCheck, Tags, Trash, Wallet, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Divider, ListRow } from '@/components/controls';
import { errorMessage, useConfirm, useNotify } from '@/components/feedback';
import { GlassSurface } from '@/components/glass';
import { Screen, ScreenHeader, SectionTitle, useTabBarSpace } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { eraseDatabase } from '@/db/client';
import { countTransactions } from '@/db/repos/transactions';
import { useQuery } from '@/hooks/use-query';
import { exportTransactionsCsv } from '@/lib/export';
import { useApp } from '@/providers/app-provider';
import { ACCENTS } from '@/theme/presets';

function RowIcon({ Icon, color }: { Icon: LucideIcon; color: string }) {
  return (
    <View className="h-9 w-9 items-center justify-center rounded-xl bg-foreground/10">
      <Icon size={18} color={color} />
    </View>
  );
}

export default function Settings() {
  const { palette, theme, currency } = useApp();
  const tabSpace = useTabBarSpace();
  const notify = useNotify();
  const { confirm, dialog } = useConfirm();
  const [exporting, setExporting] = useState(false);
  const txnCount = useQuery('settings-txn-count', countTransactions);
  const canChangeCurrency = (txnCount.data ?? 1) === 0;

  const chevron = <ChevronRight size={18} color={palette.muted} />;
  const go = (href: Href) => () => router.push(href);

  const modeLabel = theme.mode === 'dark' ? 'Dark' : theme.mode === 'light' ? 'Light' : 'System';
  const accentLabel = ACCENTS.find((a) => a.id === theme.accent)?.name ?? 'Violet';

  const doExport = async () => {
    setExporting(true);
    try {
      await exportTransactionsCsv(currency);
    } catch (e) {
      notify('Export failed', errorMessage(e), 'error');
    } finally {
      setExporting(false);
    }
  };

  const erase = () =>
    confirm({
      title: 'Erase all data?',
      message:
        'This permanently deletes every account, transaction, category, label and setting stored on this device. Export first if you want a copy. This cannot be undone.',
      confirmLabel: 'Erase everything',
      destructive: true,
      onConfirm: async () => {
        try {
          await eraseDatabase();
        } catch (e) {
          notify('Could not erase data', errorMessage(e), 'error');
        }
      },
    });

  const openCurrency = () => {
    if (!canChangeCurrency) {
      notify('Currency is locked', 'It can only be changed before any transactions are recorded.', 'info');
      return;
    }
    router.push('/settings/currency');
  };

  return (
    <Screen bottomInset={tabSpace} header={<ScreenHeader title="Settings" />}>
      <SectionTitle>Appearance</SectionTitle>
      <GlassSurface>
        <ListRow
          title="Theme"
          subtitle={`${modeLabel} · ${accentLabel} · Glass ${theme.glass ? 'on' : 'off'}`}
          left={<RowIcon Icon={Palette} color={palette.primaryText} />}
          right={chevron}
          onPress={go('/settings/appearance')}
        />
      </GlassSurface>

      <SectionTitle>Manage</SectionTitle>
      <GlassSurface>
        <ListRow title="Accounts" subtitle="Cash, bank accounts and credit cards" left={<RowIcon Icon={Wallet} color={palette.primaryText} />} right={chevron} onPress={go('/accounts')} />
        <Divider />
        <ListRow title="Categories" subtitle="Categories and subcategories" left={<RowIcon Icon={FolderTree} color={palette.primaryText} />} right={chevron} onPress={go('/categories')} />
        <Divider />
        <ListRow title="Labels" subtitle="Tags for transactions" left={<RowIcon Icon={Tags} color={palette.primaryText} />} right={chevron} onPress={go('/labels')} />
        <Divider />
        <ListRow
          title="Currency"
          subtitle={canChangeCurrency ? 'Tap to change' : 'Locked after the first transaction'}
          right={<Text className="text-muted-foreground font-semibold">{currency}</Text>}
          onPress={openCurrency}
          left={<RowIcon Icon={Wallet} color={palette.muted} />}
        />
      </GlassSurface>

      <SectionTitle>Privacy & data</SectionTitle>
      <GlassSurface>
        <ListRow title="Privacy" subtitle="How EXP handles your data" left={<RowIcon Icon={ShieldCheck} color={palette.success} />} right={chevron} onPress={go('/settings/privacy')} />
        <Divider />
        <ListRow
          title={exporting ? 'Exporting…' : 'Export data (CSV)'}
          subtitle="All transactions, to a file you can share"
          left={<RowIcon Icon={Download} color={palette.primaryText} />}
          onPress={exporting ? undefined : doExport}
        />
        <Divider />
        <ListRow title="Erase all data" subtitle="Delete everything stored on this device" left={<RowIcon Icon={Trash} color={palette.destructive} />} onPress={erase} />
      </GlassSurface>

      <Text className="text-muted-foreground text-xs text-center mt-2">EXP · Offline edition · Your data stays on this device</Text>
      {dialog}
    </Screen>
  );
}
