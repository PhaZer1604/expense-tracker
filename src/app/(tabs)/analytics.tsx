import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Divider, IconBadge, Segmented } from "@/components/controls";
import { DonutChart, type DonutSlice } from "@/components/donut-chart";
import { EmptyState } from "@/components/finance";
import { MonthSwitcher } from "@/components/month-switcher";
import {
  Screen,
  ScreenHeader,
  SectionTitle,
  useTabBarSpace,
} from "@/components/screen";
import { Card } from "@/components/surface";
import { Text } from "@/components/ui/text";
import {
  getMonthSummary,
  getSubcategoryTotals,
  getTopLevelTotals,
  type CategoryTotal,
} from "@/db/repos/analytics";
import type { CategoryKind } from "@/db/types";
import { useQuery } from "@/hooks/use-query";
import { currentMonth, monthRange } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { useApp } from "@/providers/app-provider";
import { chartColor, NEUTRAL_DARK } from "@/theme/chart-colors";

/** Donut shows at most this many slices; the rest fold into "More" (legend lists all). */
const MAX_SLICES = 7;
const MORE_ID = "__more__";

export default function Analytics() {
  const { currency, palette, resolvedMode } = useApp();
  const tabSpace = useTabBarSpace();
  const [month, setMonth] = useState(currentMonth);
  const [kind, setKind] = useState<CategoryKind>("expense");
  const [drill, setDrill] = useState<{ id: string; name: string } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { from, to } = monthRange(month);

  const summary = useQuery(`an-summary-${from}`, () =>
    getMonthSummary(from, to),
  );
  const totals = useQuery(
    `an-totals-${kind}-${drill?.id ?? "root"}-${from}`,
    () =>
      drill
        ? getSubcategoryTotals(drill.id, from, to)
        : getTopLevelTotals(kind, from, to),
  );

  const rows: (CategoryTotal & { label: string })[] = (totals.data ?? []).map(
    (r) => ({
      ...r,
      label: r.is_parent_self ? `${r.name} (general)` : r.name,
    }),
  );
  const total = rows.reduce((s, r) => s + r.total, 0);
  const ranked = [...rows].sort((a, b) => b.total - a.total);

  // Fold the smallest categories into "More" but keep the fixed draw order.
  const keep = new Set(
    ranked
      .slice(0, rows.length > MAX_SLICES ? MAX_SLICES - 1 : MAX_SLICES)
      .map((r) => r.id),
  );
  const slices: DonutSlice[] = rows
    .filter((r) => keep.has(r.id))
    .map((r) => ({
      id: r.id,
      value: r.total,
      color: chartColor(r.color, resolvedMode),
      label: r.label,
    }));
  const folded = rows.filter((r) => !keep.has(r.id));
  if (folded.length) {
    slices.push({
      id: MORE_ID,
      value: folded.reduce((s, r) => s + r.total, 0),
      color: chartColor(NEUTRAL_DARK, resolvedMode),
      label: "More",
    });
  }

  const selected = selectedId
    ? (slices.find((s) => s.id === selectedId) ?? null)
    : null;
  const pct = (v: number) =>
    total > 0 ? Math.round((v / total) * 1000) / 10 : 0;

  const changeKind = (k: CategoryKind) => {
    setKind(k);
    setDrill(null);
    setSelectedId(null);
  };

  const openRow = (r: CategoryTotal & { label: string }) => {
    if (!drill && r.has_children) {
      setDrill({ id: r.id, name: r.name });
      setSelectedId(null);
    } else {
      setSelectedId((cur) => (cur === r.id ? null : r.id));
    }
  };

  const net = (summary.data?.income ?? 0) - (summary.data?.expense ?? 0);

  return (
    <Screen bottomInset={tabSpace} header={<ScreenHeader title="Insights" />}>
      <MonthSwitcher
        value={month}
        onChange={(m) => {
          setMonth(m);
          setSelectedId(null);
        }}
      />

      <View className="flex-row gap-2">
        <Tile
          label="Income"
          value={formatMoney(summary.data?.income ?? 0, currency, {
            compact: true,
          })}
        />
        <Tile
          label="Spent"
          value={formatMoney(summary.data?.expense ?? 0, currency, {
            compact: true,
          })}
        />
        <Tile
          label="Net"
          value={formatMoney(net, currency, { compact: true, signed: true })}
          tone={net < 0 ? "negative" : net > 0 ? "positive" : undefined}
        />
      </View>

      <Segmented<CategoryKind>
        value={kind}
        onChange={changeKind}
        options={[
          { value: "expense", label: "Spending" },
          { value: "income", label: "Income" },
        ]}
      />

      <Card className="items-center gap-4 p-5" radius={28}>
        {drill ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to all categories"
            onPress={() => {
              setDrill(null);
              setSelectedId(null);
            }}
            className="flex-row items-center gap-1 self-start rounded-full bg-foreground/10 py-1.5 pl-2 pr-3"
          >
            <ChevronLeft size={16} color={palette.foreground} />
            <Text className="text-foreground text-sm font-semibold">
              {drill.name}
            </Text>
          </Pressable>
        ) : null}
        <DonutChart
          slices={slices}
          selectedId={selectedId}
          onSelect={(id) => {
            const row = rows.find((r) => r.id === id);
            if (row && !drill && row.has_children && selectedId === id)
              openRow(row);
            else setSelectedId((cur) => (cur === id ? null : id));
          }}
          trackColor={palette.border}
          centerTitle={
            selected
              ? `${selected.label} · ${pct(selected.value)}%`
              : kind === "expense"
                ? "Total spent"
                : "Total income"
          }
          centerValue={formatMoney(selected ? selected.value : total, currency)}
        />
        {total === 0 && !totals.loading && (
          <EmptyState
            title={
              kind === "expense"
                ? "No spending this month"
                : "No income this month"
            }
            body="Transfers between your accounts aren’t counted here."
          />
        )}
      </Card>

      {ranked.length ? (
        <>
          <SectionTitle>
            {drill ? `${drill.name} breakdown` : "By category"}
          </SectionTitle>
          <Card>
            {ranked.map((r, i) => {
              const share = pct(r.total);
              const color = chartColor(r.color, resolvedMode);
              const active = selectedId === r.id;
              return (
                <View key={r.id}>
                  {i > 0 ? <Divider /> : null}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${r.label}, ${formatMoney(r.total, currency)}, ${share} percent`}
                    accessibilityHint={
                      !drill && r.has_children
                        ? "Shows subcategories"
                        : undefined
                    }
                    onPress={() => openRow(r)}
                    className={`flex-row items-center gap-3 px-4 py-3 ${active ? "bg-foreground/10" : "active:bg-foreground/5"}`}
                  >
                    <IconBadge icon={r.icon} color={color} size={36} />
                    <View className="flex-1 gap-1.5">
                      <View className="flex-row items-baseline justify-between gap-2">
                        <Text
                          className="text-foreground flex-1"
                          numberOfLines={1}
                        >
                          {r.label}
                        </Text>
                        <Text className="text-foreground font-semibold">
                          {formatMoney(r.total, currency)}
                        </Text>
                      </View>
                      <View className="flex-row items-center gap-2">
                        <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/10">
                          <View
                            style={{
                              width: `${Math.max(share, 1)}%`,
                              backgroundColor: color,
                            }}
                            className="h-full rounded-full"
                          />
                        </View>
                        <Text className="text-muted-foreground w-12 text-right text-xs">
                          {share}%
                        </Text>
                      </View>
                    </View>
                    {!drill && r.has_children ? (
                      <ChevronRight size={16} color={palette.muted} />
                    ) : null}
                  </Pressable>
                </View>
              );
            })}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function Tile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "positive" | "negative";
}) {
  return (
    <Card className="px-3 py-3" style={{ flex: 1 }} radius={18}>
      <Text className="text-muted-foreground text-xs">{label}</Text>
      <Text
        className={`text-base font-bold ${tone === "negative" ? "text-destructive" : tone === "positive" ? "text-success" : "text-foreground"}`}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
    </Card>
  );
}
