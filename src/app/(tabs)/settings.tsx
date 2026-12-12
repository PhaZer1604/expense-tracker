import { Divider, ListRow } from "@/components/controls";
import { errorMessage, useConfirm, useNotify } from "@/components/feedback";
import {
  Screen,
  ScreenHeader,
  SectionTitle,
  useTabBarSpace,
} from "@/components/screen";
import { Card } from "@/components/surface";
import { Text } from "@/components/ui/text";
import { eraseDatabase } from "@/db/client";
import { countTransactions } from "@/db/repos/transactions";
import { useQuery } from "@/hooks/use-query";
import { exportTransactionsCsv } from "@/lib/export";
import { useApp } from "@/providers/app-provider";
import { router, type Href } from "expo-router";
import {
  ChevronRight,
  Download,
  FolderTree,
  Palette,
  ShieldCheck,
  Tags,
  Trash,
  Wallet,
  type LucideIcon,
} from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";

function RowIcon({ Icon, color }: { Icon: LucideIcon; color: string }) {
  return (
    <View className="h-9 w-9 items-center justify-center rounded-xl bg-foreground/10">
      <Icon size={18} color={color} />
    </View>
  );
}

export default function Settings() {
  const { palette, currency } = useApp();
  const tabSpace = useTabBarSpace();
  const notify = useNotify();
  const { confirm, dialog } = useConfirm();
  const [exporting, setExporting] = useState(false);
  const txnCount = useQuery("settings-txn-count", countTransactions);
  const canChangeCurrency = (txnCount.data ?? 1) === 0;

  const chevron = <ChevronRight size={18} color={palette.muted} />;
  const go = (href: Href) => () => router.push(href);

  const doExport = async () => {
    setExporting(true);
    try {
      await exportTransactionsCsv(currency);
    } catch (e) {
      notify("Export failed", errorMessage(e), "error");
    } finally {
      setExporting(false);
    }
  };

  const erase = () =>
    confirm({
      title: "Erase all data?",
      message:
        "This permanently deletes every account, transaction, category, label and setting stored on this device. Export first if you want a copy. This cannot be undone.",
      confirmLabel: "Erase everything",
      destructive: true,
      onConfirm: async () => {
        try {
          await eraseDatabase();
        } catch (e) {
          notify("Could not erase data", errorMessage(e), "error");
        }
      },
    });

  const openCurrency = () => {
    if (!canChangeCurrency) {
      notify(
        "Currency is locked",
        "It can only be changed before any transactions are recorded.",
        "info",
      );
      return;
    }
    router.push("/settings/currency");
  };

  return (
    <Screen bottomInset={tabSpace} header={<ScreenHeader title="Settings" />}>
      <SectionTitle>General</SectionTitle>
      <Card>
        <ListRow
          title="Appearance"
          left={<RowIcon Icon={Palette} color={palette.primary} />}
          right={chevron}
          onPress={go("/settings/appearance")}
        />
        <Divider />
        <ListRow
          title="Accounts"
          left={<RowIcon Icon={Wallet} color={palette.primary} />}
          right={chevron}
          onPress={go("/accounts")}
        />
        <Divider />
        <ListRow
          title="Categories"
          left={<RowIcon Icon={FolderTree} color={palette.primary} />}
          right={chevron}
          onPress={go("/categories")}
        />
        <Divider />
        <ListRow
          title="Labels"
          left={<RowIcon Icon={Tags} color={palette.primary} />}
          right={chevron}
          onPress={go("/labels")}
        />
        <Divider />
        <ListRow
          title="Default Currency"
          right={
            <Text className="text-muted-foreground font-semibold">
              {currency}
            </Text>
          }
          onPress={openCurrency}
          left={<RowIcon Icon={Wallet} color={palette.muted} />}
        />
      </Card>

      <SectionTitle>Privacy & data</SectionTitle>
      <Card>
        <ListRow
          title="Privacy"
          left={<RowIcon Icon={ShieldCheck} color={palette.primary} />}
          right={chevron}
          onPress={go("/settings/privacy")}
        />
        <Divider />
        <ListRow
          title={exporting ? "Exporting…" : "Export data (CSV)"}
          left={<RowIcon Icon={Download} color={palette.primary} />}
          onPress={exporting ? undefined : doExport}
        />
        <Divider />
        <ListRow
          title="Erase all data"
          left={<RowIcon Icon={Trash} color={palette.destructive} />}
          onPress={erase}
        />
      </Card>

      <Text className="text-muted-foreground text-xs text-center mt-2">
        EXP · Your data stays on this device
      </Text>
      {dialog}
    </Screen>
  );
}
