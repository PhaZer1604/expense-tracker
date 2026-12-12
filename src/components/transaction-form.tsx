import {
	ArrowRight,
	Calendar,
	ChevronDown,
	Delete,
	Lock,
	Pencil,
	Tag,
	Trash2,
	Wallet,
} from "lucide-react-native";
import {
	useEffect,
	useRef,
	useState,
	type ComponentRef,
	type ReactNode,
	type Ref,
} from "react";
import {
	Keyboard,
	Modal,
	Pressable,
	ScrollView,
	StyleSheet,
	TextInput,
	useWindowDimensions,
	View,
} from "react-native";
import Animated, {
	FadeIn,
	FadeOut,
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from "react-native-reanimated";

import { BottomPanel, type BottomPanelHandle } from "@/components/bottom-panel";
import { AddChip, Chip, ChipRow, Field } from "@/components/controls";
import { DateField } from "@/components/date-field";
import { errorMessage, useConfirm, useNotify } from "@/components/feedback";
import { Button, ButtonText } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { listAccounts } from "@/db/repos/accounts";
import { listCategoryTree } from "@/db/repos/categories";
import { createLabel, listLabels } from "@/db/repos/labels";
import {
	createTransaction,
	deleteTransaction,
	updateTransaction,
} from "@/db/repos/transactions";
import type { TransactionType, TransactionView } from "@/db/types";
import { useQuery } from "@/hooks/use-query";
import { withAlpha } from "@/lib/color";
import { dayLabel, timeLabel } from "@/lib/dates";
import { AppIcon } from "@/lib/icons";
import {
	applyAmountKey,
	currencyDigits,
	currencySymbol,
	evaluateAmount,
	formatMoney,
	minorToInput,
} from "@/lib/money";
import { useApp } from "@/providers/app-provider";

interface Props {
  /** Existing transaction when editing. */
  existing?: TransactionView;
}

/** What the bottom area shows instead of the keypad. */
type Sheet = "labels";
/** Pickers that float over the form in a popover, leaving the keypad in place. */
type Pop = "from" | "to" | "date";
type Frame = { x: number; y: number; width: number; height: number };
type ViewRef = ComponentRef<typeof View>;

const TYPES: { value: TransactionType; label: string }[] = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfer" },
];
const AMOUNT_SIZE = 40;
const SUM_AMOUNT_SIZE = 30;
const SHEET_HEIGHT = 256;
const DAY = 24 * 60 * 60 * 1000;

export function TransactionForm({ existing }: Props) {
  const { currency, palette } = useApp();
  const notify = useNotify();
  const { confirm, dialog } = useConfirm();
  const panel = useRef<BottomPanelHandle>(null);

  const [type, setType] = useState<TransactionType>(
    existing?.type ?? "expense",
  );
  const [amount, setAmount] = useState(
    existing ? minorToInput(existing.amount, currency) : "",
  );
  const [accountId, setAccountId] = useState<string | null>(
    existing?.account_id ?? null,
  );
  const [toAccountId, setToAccountId] = useState<string | null>(
    existing?.to_account_id ?? null,
  );
  const [categoryId, setCategoryId] = useState<string | null>(
    existing?.category_id ?? null,
  );
  const [labelIds, setLabelIds] = useState<string[]>(
    existing?.labels.map((l) => l.id) ?? [],
  );
  const [note, setNote] = useState(existing?.note ?? "");
  const [occurredAt, setOccurredAt] = useState(
    () => existing?.occurred_at ?? Date.now(),
  );
  const [newLabel, setNewLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [padOpen, setPadOpen] = useState(!existing);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [pop, setPop] = useState<{ kind: Pop; at: Frame } | null>(null);
  const anchors = useRef<Partial<Record<Pop, ViewRef | null>>>({});

  const typeInfo = TYPES.find((t) => t.value === type) ?? TYPES[0];
  const toneOf = (t: TransactionType) =>
    t === "income" ? palette.success : palette.primary;
  const tone = toneOf(type);
  const accent = type === "income" ? palette.success : palette.primary;
  // White reads on the green; the accent brings its own contrast color.
  const onAccent = type === "income" ? "#fff" : palette.primaryForeground;

  // Any operator, even a trailing one, starts sum mode so the animation fires on the key press.
  const isSum = /[+−×÷]/.test(amount);
  const total = isSum ? evaluateAmount(amount, currency) : null;
  const result = total == null ? "—" : formatMoney(total, currency);
  const [whole, frac] = (amount.replace(/[+−×÷]$/, "") || "0").split(".");
  // Shrinks the amount while a sum is being typed, so the sum above it reads first.
  const amountSize = useSharedValue(isSum ? SUM_AMOUNT_SIZE : AMOUNT_SIZE);
  useEffect(() => {
    amountSize.set(
      withTiming(isSum ? SUM_AMOUNT_SIZE : AMOUNT_SIZE, { duration: 180 }),
    );
  }, [isSum, amountSize]);
  const amountStyle = useAnimatedStyle(() => ({
    fontSize: amountSize.get(),
    lineHeight: Math.round(amountSize.get() * 1.15),
  }));
  const shownAmount = isSum
    ? result
    : currencySymbol(currency) +
      Number(whole).toLocaleString() +
      (frac === undefined ? "" : `.${frac}`);

  const accounts = useQuery("form-accounts", () =>
    listAccounts({ includeArchived: true }),
  );
  const kind = type === "income" ? "income" : "expense";
  const tree = useQuery(`form-cats-${kind}`, () => listCategoryTree(kind));
  const labels = useQuery("form-labels", listLabels);

  // Archived accounts are hidden unless this transaction already uses them.
  const usable = (accounts.data ?? []).filter(
    (a) =>
      !a.is_archived ||
      a.id === existing?.account_id ||
      a.id === existing?.to_account_id,
  );
  const fromAccount = accountId ?? usable[0]?.id ?? null;
  const nameOf = (id: string | null) =>
    usable.find((a) => a.id === id)?.name ?? "Choose";

  const roots = tree.data ?? [];
  const selectedRoot = roots.find(
    (r) => r.id === categoryId || r.children.some((c) => c.id === categoryId),
  );
  const chosenLabels = (labels.data ?? []).filter((l) =>
    labelIds.includes(l.id),
  );

  const openSheet = (s: Sheet) => {
    Keyboard.dismiss();
    setSheet((cur) => (cur === s ? null : s));
  };
  const openPop = (kind: Pop) => {
    Keyboard.dismiss();
    setSheet(null);
    anchors.current[kind]?.measureInWindow((x, y, width, height) =>
      setPop({ kind, at: { x, y, width, height } }),
    );
  };
  const openPad = () => {
    Keyboard.dismiss();
    setSheet(null);
    setPadOpen(true);
  };

  const changeType = (t: TransactionType) => {
    setType(t);
    // Category kinds differ between expense and income; transfers have none.
    if ((t === "income") !== (type === "income") || t === "transfer")
      setCategoryId(null);
    setSheet(null);
  };

  const toggleLabel = (id: string) =>
    setLabelIds((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );

  const addLabel = async () => {
    if (!newLabel?.trim()) {
      setNewLabel(null);
      return;
    }
    try {
      const id = await createLabel(newLabel);
      setLabelIds((ids) => (ids.includes(id) ? ids : [...ids, id]));
      setNewLabel(null);
    } catch (e) {
      notify("Could not add label", errorMessage(e), "error");
    }
  };

  const draft = JSON.stringify([
    type,
    amount,
    accountId,
    toAccountId,
    categoryId,
    labelIds,
    note,
    occurredAt,
    newLabel,
  ]);
  const [initialDraft] = useState(draft);

  const requestClose = () => {
    if (saving) return;
    if (draft === initialDraft) {
      panel.current?.close();
      return;
    }
    confirm({
      title: existing ? "Discard changes?" : "Discard transaction?",
      message: existing
        ? "Your changes won’t be saved."
        : "What you entered won’t be saved.",
      confirmLabel: "Discard",
      destructive: true,
      onConfirm: () => panel.current?.close(),
    });
  };

  const save = async () => {
    const minor = evaluateAmount(amount, currency);
    if (minor == null || minor <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    if (type === "transfer" && (!toAccountId || toAccountId === fromAccount)) {
      setError("Pick two different accounts.");
      openPop("to");
      return;
    }
    setError(null);
    setSaving(true);
    const input = {
      type,
      amount: minor,
      account_id: fromAccount ?? "",
      to_account_id: type === "transfer" ? toAccountId : null,
      category_id: type === "transfer" ? null : categoryId,
      note,
      occurred_at: occurredAt,
      label_ids: labelIds,
    };
    try {
      if (existing) await updateTransaction(existing.id, input);
      else await createTransaction(input);
      panel.current?.close();
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  };

  // With a sum on screen the button first resolves it, like a calculator's "=".
  const primary = () => {
    if (!isSum) return save();
    if (total != null) setAmount(minorToInput(Math.abs(total), currency));
  };
  const primaryLabel = saving
    ? "Saving…"
    : isSum
      ? `= ${result}`
      : existing
        ? "Save changes"
        : `Save ${type}`;

  const remove = () =>
    confirm({
      title: "Delete transaction?",
      message: "This removes it permanently and updates your account balances.",
      confirmLabel: "Delete",
      destructive: true,
      onConfirm: async () => {
        if (!existing) return;
        await deleteTransaction(existing.id);
        panel.current?.close();
      },
    });

  const header = existing ? (
    <View className="flex-1 flex-row items-center gap-2">
      <Text className="text-foreground text-[17px] font-bold">
        Edit transaction
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Type: ${typeInfo.label}, can't be changed`}
        onPress={() =>
          notify(
            "Type can’t be changed",
            "Delete this one and add a new transaction instead.",
          )
        }
        style={{ backgroundColor: withAlpha(tone, 0.15) }}
        className="h-7 flex-row items-center gap-1 rounded-full pl-2 pr-2.5"
      >
        <Lock size={13} color={tone} strokeWidth={2.4} />
        <Text className="text-xs font-bold" style={{ color: tone }}>
          {typeInfo.label}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete transaction"
        hitSlop={10}
        onPress={remove}
        className="ml-auto h-10 w-10 items-center justify-center rounded-xl bg-foreground/10"
      >
        <Trash2 size={18} color={palette.foreground} />
      </Pressable>
    </View>
  ) : (
    <View
      accessibilityRole="tablist"
      className="h-10 flex-1 flex-row gap-0.5 rounded-xl bg-foreground/10 p-[3px]"
    >
      {TYPES.map((t) => {
        const on = t.value === type;
        return (
          <Pressable
            key={t.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => changeType(t.value)}
            // Selected look goes in `style`: toggling `shadow-sm` (CSS variables) remounts the tab.
            style={
              on
                ? {
                    backgroundColor: palette.card,
                    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.12)",
                  }
                : undefined
            }
            className="flex-1 items-center justify-center rounded-[9px]"
          >
            <Text
              className="text-[13px] font-semibold"
              style={{ color: on ? toneOf(t.value) : palette.muted }}
            >
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  const sheetTitles: Record<Sheet | Pop, string> = {
    from:
      type === "transfer"
        ? "From account"
        : type === "income"
          ? "Received in"
          : "Paid from",
    to: "To account",
    date: "Date & time",
    labels: "Labels",
  };
  const selectStyle = (on: boolean) => ({
    borderColor: on ? tone : palette.border,
    backgroundColor: on ? withAlpha(tone, 0.12) : palette.card,
  });

  const popBody = (kind: Pop) => {
    if (kind === "from" || kind === "to") {
      const value = kind === "from" ? fromAccount : toAccountId;
      const list =
        kind === "to" ? usable.filter((a) => a.id !== fromAccount) : usable;
      return (
        <View className="gap-1.5">
          {list.map((a) => (
            <Pressable
              key={a.id}
              accessibilityRole="button"
              accessibilityState={{ selected: a.id === value }}
              onPress={() => {
                if (kind === "from") setAccountId(a.id);
                else setToAccountId(a.id);
                setPop(null);
              }}
              style={selectStyle(a.id === value)}
              className="h-12 flex-row items-center gap-3 rounded-xl border-[1.5px] px-3"
            >
              <AppIcon name={a.icon} size={18} color={palette.muted} />
              <View className="flex-1">
                <Text className="text-foreground text-sm font-semibold">
                  {a.name}
                </Text>
                <Text className="text-muted-foreground text-xs">
                  {formatMoney(a.balance, currency)}
                </Text>
              </View>
              {a.id === value ? (
                <Text className="text-xs font-bold" style={{ color: tone }}>
                  Selected
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      );
    }
    const quick = [
      { label: "Now", at: () => Date.now() },
      { label: "Yesterday", at: () => Date.now() - DAY },
      { label: "2 days ago", at: () => Date.now() - 2 * DAY },
    ];
    return (
      <View className="gap-3">
        <ChipRow>
          {quick.map((q) => (
            <Chip
              key={q.label}
              label={q.label}
              onPress={() => setOccurredAt(q.at())}
            />
          ))}
        </ChipRow>
        <View className="flex-row gap-2">
          <View className="flex-1">
            <DateField
              label="Date"
              value={occurredAt}
              onChange={setOccurredAt}
            />
          </View>
          <View className="flex-1">
            <DateField
              label="Time"
              mode="time"
              value={occurredAt}
              onChange={setOccurredAt}
            />
          </View>
        </View>
      </View>
    );
  };

  const sheetBody = () => (
    <View className="gap-2.5">
      <ChipRow>
        {(labels.data ?? []).map((l) => (
          <Chip
            key={l.id}
            label={l.name}
            color={l.color}
            selected={labelIds.includes(l.id)}
            onPress={() => toggleLabel(l.id)}
          />
        ))}
        {newLabel === null ? (
          <AddChip label="New label" onPress={() => setNewLabel("")} />
        ) : null}
      </ChipRow>
      {newLabel !== null ? (
        <View className="flex-row items-end gap-2">
          <View className="flex-1">
            <Field
              label="New label"
              value={newLabel}
              onChangeText={setNewLabel}
              placeholder="e.g. Groceries run"
              autoFocus
              onSubmitEditing={addLabel}
              returnKeyType="done"
            />
          </View>
          <Button className="h-12 rounded-xl" onPress={addLabel}>
            <ButtonText>Add</ButtonText>
          </Button>
        </View>
      ) : null}
      <Text className="text-muted-foreground text-xs">
        Pick any number of labels. They filter reports later.
      </Text>
    </View>
  );

  return (
    <BottomPanel
      ref={panel}
      title={existing ? "Edit transaction" : "New transaction"}
      header={header}
      onRequestClose={requestClose}
      footer={
        sheet ? (
          <View style={{ height: SHEET_HEIGHT }}>
            <View className="h-9 flex-row items-center justify-between border-t border-foreground/10 pt-1.5">
              <Text className="text-foreground text-[15px] font-bold">
                {sheetTitles[sheet]}
              </Text>
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setSheet(null)}
                className="h-9 justify-center px-1"
              >
                <Text className="text-sm font-bold" style={{ color: tone }}>
                  Done
                </Text>
              </Pressable>
            </View>
            <ScrollView
              className="flex-1"
              contentContainerStyle={{ paddingTop: 6 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {sheetBody()}
            </ScrollView>
          </View>
        ) : (
          <View className="gap-1.5">
            {padOpen ? (
              <Keypad
                onKey={(k) =>
                  setAmount((a) =>
                    k === "clear" ? "" : applyAmountKey(a, k, currency),
                  )
                }
                decimals={currencyDigits(currency) > 0}
                tone={tone}
              />
            ) : null}
            {error ? (
              <Text
                accessibilityLiveRegion="polite"
                className="text-destructive text-sm text-center"
              >
                {error}
              </Text>
            ) : null}
            <Button
              size="lg"
              className="h-12 rounded-xl"
              style={{ backgroundColor: accent }}
              onPress={primary}
              isDisabled={saving}
            >
              <ButtonText className="text-base font-bold">
                {primaryLabel}
              </ButtonText>
            </Button>
          </View>
        )
      }
    >
      {pop ? (
        <Popover
          at={pop.at}
          title={sheetTitles[pop.kind]}
          onClose={() => setPop(null)}
        >
          {popBody(pop.kind)}
        </Popover>
      ) : null}
      <View className="h-9 flex-row items-center gap-2">
        {type !== "transfer" ? (
          <InlinePicker
            ref={(v) => {
              anchors.current.from = v;
            }}
            icon={<Wallet size={16} color={palette.muted} />}
            label={sheetTitles.from}
            value={nameOf(fromAccount)}
            trailing={<ChevronDown size={14} color={palette.muted} />}
            onPress={() => openPop("from")}
          />
        ) : null}
        <View className="ml-auto">
          <InlinePicker
            ref={(v) => {
              anchors.current.date = v;
            }}
            icon={<Calendar size={16} color={palette.muted} />}
            label="Date and time"
            value={`${dayLabel(occurredAt)}, ${timeLabel(occurredAt)}`}
            onPress={() => openPop("date")}
          />
        </View>
      </View>

      {/* Not a TextInput, so the system keyboard never opens; the keypad in the footer edits it. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Amount ${amount || "0"}${isSum ? `, equals ${result}` : ""}`}
        accessibilityHint={
          padOpen && !sheet ? "Hides the keypad" : "Shows the keypad"
        }
        onPress={() => (padOpen && !sheet ? setPadOpen(false) : openPad())}
      >
        {isSum ? (
          <Animated.View
            entering={FadeIn.duration(180)}
            exiting={FadeOut.duration(120)}
            style={{ alignItems: "flex-end" }}
          >
            <Text
              className="text-muted-foreground text-[15px]"
              numberOfLines={1}
            >
              {amount.replace(/([+−×÷])/g, " $1 ")}
            </Text>
          </Animated.View>
        ) : null}
        <View className="flex-row items-center justify-between gap-3">
          <Text className="text-foreground text-[13px] font-semibold">
            {currencySymbol(currency)} {currency}
          </Text>
          <Animated.Text
            style={[
              {
                flexShrink: 1,
                color: amount ? palette.foreground : palette.muted,
                fontWeight: "600",
                fontVariant: ["tabular-nums"],
              },
              amountStyle,
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {shownAmount}
          </Animated.Text>
        </View>
      </Pressable>

      {type === "transfer" ? (
        <View className="flex-row items-center gap-1">
          <AccountBox
            ref={(v) => {
              anchors.current.from = v;
            }}
            label="From"
            value={nameOf(fromAccount)}
            active={pop?.kind === "from"}
            tone={tone}
            onPress={() => openPop("from")}
          />
          <ArrowRight size={22} color={palette.muted} />
          <AccountBox
            ref={(v) => {
              anchors.current.to = v;
            }}
            label="To"
            value={nameOf(toAccountId)}
            active={pop?.kind === "to"}
            tone={tone}
            onPress={() => openPop("to")}
          />
        </View>
      ) : (
        <View className="gap-1">
          <Text className="text-muted-foreground text-xs font-semibold">
            Category
          </Text>
          <Carousel>
            {roots.map((r) => {
              const on = selectedRoot?.id === r.id;
              return (
                <Pressable
                  key={r.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  onPress={() => setCategoryId(r.id)}
                  style={{
                    backgroundColor: on ? accent : palette.card,
                    borderColor: on ? accent : palette.border,
                  }}
                  className="h-[38px] flex-row items-center gap-1.5 rounded-full border-[1.5px] pl-[7px] pr-3.5"
                >
                  <View
                    style={{
                      backgroundColor: on ? onAccent : withAlpha(r.color, 0.18),
                    }}
                    className="h-6 w-6 items-center justify-center rounded-full"
                  >
                    <AppIcon
                      name={r.icon}
                      size={14}
                      color={r.color}
                      strokeWidth={2.2}
                    />
                  </View>
                  <Text
                    className="text-sm font-semibold"
                    style={{ color: on ? onAccent : palette.foreground }}
                  >
                    {r.name}
                  </Text>
                </Pressable>
              );
            })}
          </Carousel>
          {selectedRoot && selectedRoot.children.length ? (
            <Carousel height={32}>
              {[
                {
                  id: selectedRoot.id,
                  name: "None",
                  icon: "none",
                  color: palette.muted,
                },
                ...selectedRoot.children,
              ].map((c) => (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: categoryId === c.id }}
                  onPress={() => setCategoryId(c.id)}
                  style={selectStyle(categoryId === c.id)}
                  className="h-[30px] flex-row items-center gap-1 rounded-full border-[1.5px] pl-2 pr-3"
                >
                  <AppIcon name={c.icon} size={14} color={c.color} />
                  <Text
                    className="text-[13px] font-medium"
                    style={{
                      color: categoryId === c.id ? tone : palette.foreground,
                    }}
                  >
                    {c.name}
                  </Text>
                </Pressable>
              ))}
            </Carousel>
          ) : null}
        </View>
      )}

      <View className="flex-row gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Labels: ${chosenLabels.map((l) => l.name).join(", ") || "none"}`}
          onPress={() => openSheet("labels")}
          style={{ borderColor: sheet === "labels" ? tone : palette.border }}
          className="h-11 flex-1 flex-row items-center gap-1.5 rounded-xl border-[1.5px] px-3"
        >
          <Tag
            size={16}
            color={chosenLabels.length ? palette.foreground : palette.muted}
          />
          <Text
            numberOfLines={1}
            className="shrink text-sm font-semibold"
            style={{
              color: chosenLabels.length ? palette.foreground : palette.muted,
            }}
          >
            {chosenLabels.length === 0
              ? "Labels"
              : chosenLabels.length === 1
                ? chosenLabels[0].name
                : `${chosenLabels.length} labels`}
          </Text>
        </Pressable>
        <View className="h-11 flex-[2] flex-row items-center gap-2 rounded-xl bg-foreground/10 px-3">
          <Pencil size={16} color={palette.muted} />
          <TextInput
            accessibilityLabel="Note"
            value={note}
            onChangeText={setNote}
            placeholder="Note (optional)"
            placeholderTextColor={palette.muted}
            maxLength={200}
            onFocus={() => {
              setSheet(null);
              setPadOpen(false);
            }}
            style={{
              flex: 1,
              color: palette.foreground,
              fontFamily: palette.font,
              fontSize: 14,
              paddingVertical: 0,
            }}
          />
        </View>
      </View>

      {dialog}
    </BottomPanel>
  );
}

/** Borderless "icon + value" button used in the row under the header. */
function InlinePicker({
  ref,
  icon,
  label,
  value,
  trailing,
  onPress,
}: {
  ref?: Ref<ViewRef>;
  icon: ReactNode;
  label: string;
  value: string;
  trailing?: ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      className="h-9 max-w-[200px] flex-row items-center gap-1.5"
    >
      {icon}
      <Text
        numberOfLines={1}
        className="text-foreground shrink text-[13px] font-semibold"
      >
        {value}
      </Text>
      {trailing}
    </Pressable>
  );
}

/** Transfer "From" / "To" box. */
function AccountBox({
  ref,
  label,
  value,
  active,
  tone,
  onPress,
}: {
  ref?: Ref<ViewRef>;
  label: string;
  value: string;
  active: boolean;
  tone: string;
  onPress: () => void;
}) {
  const { palette } = useApp();
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      style={{ borderColor: active ? tone : palette.border }}
      className="h-12 flex-1 justify-center gap-0.5 rounded-xl border-[1.5px] px-3"
    >
      <Text className="text-muted-foreground text-[11px] font-medium">
        {label}
      </Text>
      <Text numberOfLines={1} className="text-foreground text-sm font-semibold">
        {value}
      </Text>
    </Pressable>
  );
}

/** Floating card under (or above, near the bottom) its trigger. Tap outside to close. */
function Popover({
  at,
  title,
  onClose,
  children,
}: {
  at: Frame;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { palette } = useApp();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const width = Math.min(screenW - 24, Math.max(at.width, 280));
  const left = Math.min(Math.max(at.x, 12), screenW - width - 12);
  const below = at.y + at.height / 2 < screenH / 2;
  const room = (below ? screenH - at.y - at.height : at.y) - 24;
  return (
    <Modal
      transparent
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View
        accessibilityViewIsModal
        style={{
          position: "absolute",
          left,
          width,
          maxHeight: Math.min(room, 380),
          ...(below
            ? { top: at.y + at.height + 6 }
            : { bottom: screenH - at.y + 6 }),
          backgroundColor: palette.card,
          borderColor: palette.border,
          elevation: 8,
          shadowColor: "#000",
          shadowOpacity: 0.18,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
        }}
        className="gap-2 rounded-2xl border p-3"
      >
        <Text className="text-foreground text-[15px] font-bold">{title}</Text>
        <ScrollView
          style={{ flexGrow: 0 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

/** Sideways-scrolling row that bleeds through the panel's side padding. */
function Carousel({
  children,
  height = 40,
}: {
  children: ReactNode;
  height?: number;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ marginHorizontal: -16, flexGrow: 0, height }}
      contentContainerStyle={{
        gap: 6,
        paddingHorizontal: 16,
        alignItems: "center",
      }}
    >
      {children}
    </ScrollView>
  );
}

// Calculator layout: digits on the left, operators down the right side.
const KEYS = [
  "7",
  "8",
  "9",
  "÷",
  "4",
  "5",
  "6",
  "×",
  "1",
  "2",
  "3",
  "−",
  ".",
  "0",
  "back",
  "+",
];
const KEY_LABELS: Record<string, string> = {
  back: "Backspace",
  ".": "Decimal point",
  "÷": "Divide",
  "×": "Multiply",
  "−": "Minus",
  "+": "Plus",
};

/** In-panel calculator pad for the amount. Long-press backspace clears. */
function Keypad({
  onKey,
  decimals,
  tone,
}: {
  onKey: (key: string) => void;
  decimals: boolean;
  tone: string;
}) {
  const { palette } = useApp();
  return (
    <View className="flex-row flex-wrap" style={{ margin: -3 }}>
      {KEYS.map((k) => {
        const hidden = k === "." && !decimals;
        const op = "÷×−+".includes(k);
        return (
          <View key={k} className="w-1/4" style={{ padding: 3 }}>
            <Pressable
              disabled={hidden}
              accessibilityRole="button"
              accessibilityLabel={KEY_LABELS[k] ?? k}
              accessibilityHint={
                k === "back" ? "Long press to clear" : undefined
              }
              // Fire on touch-down, not release, so typing feels instant like a real keypad.
              onPressIn={() => onKey(k)}
              onLongPress={k === "back" ? () => onKey("clear") : undefined}
              style={
                op ? { backgroundColor: withAlpha(tone, 0.14) } : undefined
              }
              className={`h-[46px] items-center justify-center rounded-xl active:opacity-60 ${hidden ? "opacity-0" : op ? "" : "bg-foreground/5"}`}
            >
              {k === "back" ? (
                <Delete size={24} color={palette.foreground} />
              ) : (
                <Text
                  className={
                    op ? "text-2xl font-medium" : "text-[22px] font-medium"
                  }
                  style={{ color: op ? tone : palette.foreground }}
                >
                  {k}
                </Text>
              )}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
