import { router } from "expo-router";
import { Funnel } from "lucide-react-native";
import { useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";

import { Chip, ChipRow, Divider, Segmented } from "@/components/controls";
import { AddFab, EmptyState, TransactionRow } from "@/components/finance";
import { MonthSwitcher } from "@/components/month-switcher";
import { Screen, ScreenHeader, useTabBarSpace } from "@/components/screen";
import { Card } from "@/components/surface";
import { Text } from "@/components/ui/text";
import { listAccounts } from "@/db/repos/accounts";
import { listLabels } from "@/db/repos/labels";
import { listTransactions } from "@/db/repos/transactions";
import type { TransactionType, TransactionView } from "@/db/types";
import { useQuery } from "@/hooks/use-query";
import { currentMonth, dayKey, dayLabel, monthRange } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { useApp } from "@/providers/app-provider";

type TypeFilter = "all" | TransactionType;

interface DayGroup {
  key: string;
  label: string;
  net: number;
  items: TransactionView[];
}

export default function Transactions() {
  const { currency, palette } = useApp();
  const tabSpace = useTabBarSpace();
  const [month, setMonth] = useState(currentMonth);
  const [type, setType] = useState<TypeFilter>("all");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [labelId, setLabelId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const { from, to } = monthRange(month);

  const filter = {
    from,
    to,
    type: type === "all" ? null : type,
    accountId,
    labelId,
  };
  const txns = useQuery(`txns-${JSON.stringify(filter)}`, () =>
    listTransactions(filter),
  );
  const accounts = useQuery("txns-accounts", () =>
    listAccounts({ includeArchived: true }),
  );
  const labels = useQuery("txns-labels", listLabels);

  const groups = useMemo<DayGroup[]>(() => {
    const map = new Map<string, DayGroup>();
    for (const t of txns.data ?? []) {
      const k = dayKey(t.occurred_at);
      let g = map.get(k);
      if (!g) {
        g = { key: k, label: dayLabel(t.occurred_at), net: 0, items: [] };
        map.set(k, g);
      }
      g.items.push(t);
      if (t.type === "income") g.net += t.amount;
      if (t.type === "expense") g.net -= t.amount;
    }
    return [...map.values()];
  }, [txns.data]);

  const activeFilters = (accountId ? 1 : 0) + (labelId ? 1 : 0);

  return (
    <Screen
      scroll={false}
      overlay={<AddFab />}
      header={
        <View className="gap-3 pb-2">
          <ScreenHeader
            title="Activity"
            right={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Filters"
                onPress={() => setShowFilters((s) => !s)}
                className={`h-10 flex-row items-center gap-1 rounded-full px-3 ${showFilters || activeFilters ? "bg-primary/20" : "bg-foreground/10"}`}
              >
                <Funnel
                  size={16}
                  color={activeFilters ? palette.primary : palette.foreground}
                />
                {activeFilters ? (
                  <Text className="text-primary text-xs font-bold">
                    {activeFilters}
                  </Text>
                ) : null}
              </Pressable>
            }
          />
          <MonthSwitcher value={month} onChange={setMonth} />
          <Segmented<TypeFilter>
            value={type}
            onChange={setType}
            options={[
              { value: "all", label: "All" },
              { value: "expense", label: "Expense" },
              { value: "income", label: "Income" },
              { value: "transfer", label: "Transfer" },
            ]}
          />
          {showFilters ? (
            <View className="gap-2">
              <Text className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                Account
              </Text>
              <ChipRow wrap={false}>
                <Chip
                  label="All"
                  selected={!accountId}
                  onPress={() => setAccountId(null)}
                />
                {(accounts.data ?? []).map((a) => (
                  <Chip
                    key={a.id}
                    label={a.name}
                    icon={a.icon}
                    selected={accountId === a.id}
                    onPress={() =>
                      setAccountId(accountId === a.id ? null : a.id)
                    }
                  />
                ))}
              </ChipRow>
              <Text className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                Label
              </Text>
              <ChipRow wrap={false}>
                <Chip
                  label="All"
                  selected={!labelId}
                  onPress={() => setLabelId(null)}
                />
                {(labels.data ?? []).map((l) => (
                  <Chip
                    key={l.id}
                    label={l.name}
                    color={l.color}
                    selected={labelId === l.id}
                    onPress={() => setLabelId(labelId === l.id ? null : l.id)}
                  />
                ))}
              </ChipRow>
            </View>
          ) : null}
        </View>
      }
    >
      <FlatList
        data={groups}
        keyExtractor={(g) => g.key}
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: tabSpace + 60,
          gap: 14,
        }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          txns.loading ? undefined : (
            <Card>
              <EmptyState
                title="Nothing here"
                body="No transactions match this month and filters."
              />
            </Card>
          )
        }
        renderItem={({ item }) => (
          <View className="gap-2">
            <View className="flex-row justify-between px-1">
              <Text className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                {item.label}
              </Text>
              {item.net !== 0 ? (
                <Text className="text-muted-foreground text-xs">
                  {formatMoney(item.net, currency, { signed: true })}
                </Text>
              ) : null}
            </View>
            <Card>
              {item.items.map((t, i) => (
                <View key={t.id}>
                  {i > 0 ? <Divider /> : null}
                  <TransactionRow
                    txn={t}
                    onPress={() =>
                      router.push({
                        pathname: "/transaction/[id]",
                        params: { id: t.id },
                      })
                    }
                  />
                </View>
              ))}
            </Card>
          </View>
        )}
      />
    </Screen>
  );
}
