import { router } from "expo-router";
import { ArrowLeftRight, Plus } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/text";
import type { AccountWithBalance, TransactionView } from "@/db/types";
import { formatMoney } from "@/lib/money";
import { useApp } from "@/providers/app-provider";

import { IconBadge } from "./controls";

export function AccountRow({
  account,
  onPress,
}: {
  account: AccountWithBalance;
  onPress?: () => void;
}) {
  const { currency, palette } = useApp();
  const isCredit = account.type === "credit";
  const limit = account.credit_limit ?? 0;
  const used =
    isCredit && limit > 0
      ? Math.min(1, Math.max(0, account.balance / limit))
      : null;

  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="flex-row items-center gap-3 px-4 py-3.5 active:bg-foreground/5"
    >
      <IconBadge icon={account.icon} color={palette.primaryText} />
      <View className="flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          <Text className="text-foreground text-base" numberOfLines={1}>
            {account.name}
          </Text>
          {account.is_archived ? (
            <Text className="text-muted-foreground text-xs">· archived</Text>
          ) : null}
        </View>
        {used != null ? (
          <View className="h-1.5 rounded-full bg-foreground/10 overflow-hidden">
            <View
              style={{
                width: `${used * 100}%`,
                backgroundColor:
                  used > 0.8 ? palette.destructive : palette.primary,
              }}
              className="h-full rounded-full"
            />
          </View>
        ) : null}
        {isCredit ? (
          <Text className="text-muted-foreground text-xs">
            {limit > 0
              ? `${formatMoney(Math.max(0, limit - account.balance), currency)} available`
              : "Amount owed"}
          </Text>
        ) : null}
      </View>
      <Text
        className={`text-base font-semibold ${
          isCredit
            ? account.balance > 0
              ? "text-destructive"
              : "text-foreground"
            : account.balance < 0
              ? "text-destructive"
              : "text-foreground"
        }`}
      >
        {formatMoney(account.balance, currency)}
      </Text>
    </Pressable>
  );
}

export function TransactionRow({
  txn,
  onPress,
}: {
  txn: TransactionView;
  onPress?: () => void;
}) {
  const { currency, palette } = useApp();
  const isTransfer = txn.type === "transfer";
  const title = isTransfer
    ? "Transfer"
    : (txn.category_name ?? "Uncategorised");
  const subtitle = isTransfer
    ? `${txn.account_name} → ${txn.to_account_name ?? ""}`
    : [txn.parent_category_name, txn.account_name].filter(Boolean).join(" · ");
  const signed = txn.type === "expense" ? -txn.amount : txn.amount;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-3 px-4 py-3 active:bg-foreground/5"
    >
      {isTransfer ? (
        <View
          style={{ width: 40, height: 40, borderRadius: 15 }}
          className="items-center justify-center bg-foreground/10"
        >
          <ArrowLeftRight size={19} color={palette.foreground} />
        </View>
      ) : (
        <IconBadge
          icon={txn.category_icon}
          color={txn.category_color ?? palette.primaryText}
        />
      )}
      <View className="flex-1 gap-0.5">
        <Text className="text-foreground text-base" numberOfLines={1}>
          {title}
        </Text>
        <Text className="text-muted-foreground text-xs" numberOfLines={1}>
          {txn.note ? `${subtitle} · ${txn.note}` : subtitle}
        </Text>
        {txn.labels.length ? (
          <View className="flex-row flex-wrap gap-1 mt-0.5">
            {txn.labels.map((l) => (
              <View
                key={l.id}
                style={{ backgroundColor: `${l.color}33` }}
                className="rounded-full px-2 py-0.5"
              >
                <Text
                  style={{ color: l.color }}
                  className="text-[10px] font-semibold"
                >
                  {l.name}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <Text
        className={`text-base font-semibold ${
          txn.type === "income"
            ? "text-success"
            : txn.type === "expense"
              ? "text-foreground"
              : "text-muted-foreground"
        }`}
      >
        {isTransfer
          ? formatMoney(txn.amount, currency)
          : formatMoney(signed, currency, { signed: true })}
      </Text>
    </Pressable>
  );
}

/** Floating "add transaction" button that sits above the tab bar. */
export function AddFab({ bottomOffset = 96 }: { bottomOffset?: number }) {
  const insets = useSafeAreaInsets();
  const { palette } = useApp();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add transaction"
      onPress={() => router.push("/transaction/new")}
      style={{
        position: "absolute",
        right: 20,
        bottom: insets.bottom + bottomOffset,
        shadowColor: palette.primary,
        shadowOpacity: 0.5,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
        elevation: 8,
      }}
      className="h-14 w-14 items-center justify-center rounded-2xl bg-primary active:opacity-80"
    >
      <Plus size={26} color={palette.primaryForeground} strokeWidth={2.5} />
    </Pressable>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <View className="items-center gap-1 px-6 py-8">
      <Text className="text-foreground font-semibold">{title}</Text>
      {body ? (
        <Text className="text-muted-foreground text-sm text-center">
          {body}
        </Text>
      ) : null}
    </View>
  );
}
