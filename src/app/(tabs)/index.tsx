import { router } from "expo-router";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";

import { Divider } from "@/components/controls";
import { ACCOUNT_CARD_WIDTH, AccountCard, EmptyState, TransactionRow } from "@/components/finance";
import { Screen, SectionTitle, useTabBarSpace } from "@/components/screen";
import { Card } from "@/components/surface";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { listAccounts } from "@/db/repos/accounts";
import { getMonthSummary } from "@/db/repos/analytics";
import { listTransactions } from "@/db/repos/transactions";
import { useQuery } from "@/hooks/use-query";
import { currentMonth, monthLabel, monthRange } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { useApp } from "@/providers/app-provider";

const CAROUSEL_GAP = 12;

export default function Home() {
  const { currency, palette } = useApp();
  const tabSpace = useTabBarSpace();
  const month = currentMonth();
  const { from, to } = monthRange(month);

  const accounts = useQuery("home-accounts", () => listAccounts());
  const recent = useQuery("home-recent", () => listTransactions({ limit: 6 }));
  const summary = useQuery(`home-summary-${from}`, () =>
    getMonthSummary(from, to),
  );

  const list = accounts.data ?? [];
  const assets = list
    .filter((a) => a.type !== "credit")
    .reduce((s, a) => s + a.balance, 0);
  const owed = list
    .filter((a) => a.type === "credit")
    .reduce((s, a) => s + a.balance, 0);

  return (
    <Screen bottomInset={tabSpace}>
      <View>
        <Heading size="2xl" className="text-foreground">
          Overview
        </Heading>
      </View>

      <Card className="gap-4 p-5" radius={28}>
        <View>
          <Text className="text-muted-foreground text-xs font-semibold uppercase tracking-widest">
            Net worth
          </Text>
          <Text
            className="text-foreground text-4xl font-bold mt-1"
            accessibilityLabel={`Net worth ${formatMoney(assets - owed, currency)}`}
          >
            {formatMoney(assets - owed, currency)}
          </Text>
        </View>
        <View className="flex-row gap-3">
          <Stat label="Assets" value={formatMoney(assets, currency)} />
          <Stat
            label="Card dues"
            value={formatMoney(owed, currency)}
            tone={owed > 0 ? "negative" : undefined}
          />
        </View>
        <View className="h-px bg-foreground/10" />
        <Text className="text-muted-foreground text-xs">
          {monthLabel(month)}
        </Text>
        <View className="flex-row gap-3">
          <View className="flex-1 flex-row items-center gap-2">
            <View className="h-8 w-8 items-center justify-center rounded-full bg-success/20">
              <ArrowDownLeft size={16} color={palette.success} />
            </View>
            <View>
              <Text className="text-muted-foreground text-xs">Income</Text>
              <Text className="text-foreground font-semibold">
                {formatMoney(summary.data?.income ?? 0, currency)}
              </Text>
            </View>
          </View>
          <View className="flex-1 flex-row items-center gap-2">
            <View className="h-8 w-8 items-center justify-center rounded-full bg-destructive/20">
              <ArrowUpRight size={16} color={palette.destructive} />
            </View>
            <View>
              <Text className="text-muted-foreground text-xs">Spent</Text>
              <Text className="text-foreground font-semibold">
                {formatMoney(summary.data?.expense ?? 0, currency)}
              </Text>
            </View>
          </View>
        </View>
      </Card>

      {list.length ? (
        <>
          <SectionTitle
            right={
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push("/accounts")}
                hitSlop={8}
              >
                <Text className="text-primary text-sm font-semibold">Manage</Text>
              </Pressable>
            }
          >
            Accounts
          </SectionTitle>
          {/* Negative margin lets cards scroll to the screen edge, past the page padding. */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={ACCOUNT_CARD_WIDTH + CAROUSEL_GAP}
            decelerationRate="fast"
            style={{ marginHorizontal: -20 }}
            contentContainerStyle={{ paddingHorizontal: 20, gap: CAROUSEL_GAP }}
          >
            {list.map((a) => (
              <AccountCard key={a.id} account={a} />
            ))}
          </ScrollView>
        </>
      ) : null}

      <SectionTitle
        right={
          <Pressable
            accessibilityRole="link"
            onPress={() => router.navigate("/transactions")}
            hitSlop={8}
          >
            <Text className="text-primary text-sm font-semibold">See all</Text>
          </Pressable>
        }
      >
        Recent activity
      </SectionTitle>
      <Card>
        {recent.data?.length ? (
          recent.data.map((t, i) => (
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
          ))
        ) : (
          <EmptyState
            title="No transactions yet"
            body="Record your first expense, income or transfer from Activity."
          />
        )}
      </Card>
    </Screen>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "negative";
}) {
  return (
    <View className="flex-1 rounded-2xl bg-foreground/5 px-3 py-2.5">
      <Text className="text-muted-foreground text-xs">{label}</Text>
      <Text
        className={`font-semibold text-base ${tone === "negative" ? "text-destructive" : "text-foreground"}`}
      >
        {value}
      </Text>
    </View>
  );
}
