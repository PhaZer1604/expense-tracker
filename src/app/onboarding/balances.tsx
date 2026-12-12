import { useLocalSearchParams } from "expo-router";
import { Trash } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { AddChip, Field, IconBadge, IconGrid } from "@/components/controls";
import { errorMessage, useNotify } from "@/components/feedback";
import { Screen, ScreenHeader, SectionTitle } from "@/components/screen";
import { Card } from "@/components/surface";
import { Button, ButtonText } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { completeOnboarding } from "@/db/repos/onboarding";
import { ACCOUNT_ICON_KEYS } from "@/lib/icons";
import { CURRENCIES, currencySymbol, parseMoney } from "@/lib/money";
import { useApp } from "@/providers/app-provider";

interface CardDraft {
  key: number;
  name: string;
  icon: string;
  owed: string;
  limit: string;
}

export default function BalancesStep() {
  const params = useLocalSearchParams<{ currency?: string }>();
  const currency = CURRENCIES.some((c) => c.code === params.currency)
    ? params.currency!
    : "INR";
  const symbol = currencySymbol(currency);
  const { palette } = useApp();
  const notify = useNotify();

  const [cash, setCash] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankIcon, setBankIcon] = useState("bank");
  const [bank, setBank] = useState("");
  const [cards, setCards] = useState<CardDraft[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const updateCard = (key: number, patch: Partial<CardDraft>) =>
    setCards((cs) => cs.map((c) => (c.key === key ? { ...c, ...patch } : c)));

  const finish = async () => {
    const errs: Record<string, string> = {};
    const amount = (text: string, field: string, allowNegative = false) => {
      if (!text.trim()) return 0;
      const v = parseMoney(text, currency, { allowNegative });
      if (v == null) errs[field] = "Enter a valid amount.";
      return v ?? 0;
    };
    const cashMinor = amount(cash, "cash");
    const bankMinor = amount(bank, "bank", true);
    if (!bankName.trim()) errs.bankName = "Give your bank account a name.";
    const cardInputs = cards.map((c) => {
      if (!c.name.trim()) errs[`card-${c.key}-name`] = "Name is required.";
      const limit = c.limit.trim()
        ? amount(c.limit, `card-${c.key}-limit`)
        : null;
      return {
        name: c.name.trim(),
        icon: c.icon,
        opening_balance: amount(c.owed, `card-${c.key}-owed`),
        credit_limit: limit,
      };
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      await completeOnboarding({
        currency,
        cash: { opening_balance: cashMinor },
        bank: {
          name: bankName.trim(),
          icon: bankIcon,
          opening_balance: bankMinor,
        },
        creditCards: cardInputs,
      });
      // The root layout guard switches to the app automatically.
    } catch (e) {
      notify("Could not finish setup", errorMessage(e), "error");
      setSaving(false);
    }
  };

  return (
    <Screen
      header={
        <ScreenHeader
          back
          title="Opening balances"
          subtitle="Step 2 of 2 · You can edit these later"
        />
      }
    >
      <SectionTitle>Cash</SectionTitle>
      <Card className="gap-4 p-4">
        <View className="flex-row items-center gap-3">
          <IconBadge icon="wallet" color={palette.primary} />
          <Text className="text-foreground font-semibold text-base">
            Cash in hand
          </Text>
        </View>
        <Field
          label="Balance"
          prefix={symbol}
          value={cash}
          onChangeText={setCash}
          placeholder="0"
          keyboardType="decimal-pad"
          error={errors.cash}
        />
      </Card>

      <SectionTitle>Bank account</SectionTitle>
      <Card className="gap-4 p-4">
        <Field
          label="Account name"
          value={bankName}
          onChangeText={setBankName}
          placeholder="e.g. Savings account"
          error={errors.bankName}
        />
        <Field
          label="Balance"
          prefix={symbol}
          value={bank}
          onChangeText={setBank}
          placeholder="0"
          keyboardType="numbers-and-punctuation"
          hint="Use a minus sign if the account is overdrawn."
          error={errors.bank}
        />
        <Text className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
          Icon
        </Text>
        <IconGrid
          icons={ACCOUNT_ICON_KEYS}
          value={bankIcon}
          onChange={setBankIcon}
        />
      </Card>

      <SectionTitle>Credit cards (optional)</SectionTitle>
      {cards.map((c) => (
        <Card key={c.key} className="gap-4 p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-foreground font-semibold">Credit card</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove credit card"
              hitSlop={10}
              onPress={() =>
                setCards((cs) => cs.filter((x) => x.key !== c.key))
              }
            >
              <Trash size={18} color={palette.destructive} />
            </Pressable>
          </View>
          <Field
            label="Card name"
            value={c.name}
            onChangeText={(name) => updateCard(c.key, { name })}
            placeholder="e.g. Travel card"
            error={errors[`card-${c.key}-name`]}
          />
          <Field
            label="Amount owed"
            prefix={symbol}
            value={c.owed}
            onChangeText={(owed) => updateCard(c.key, { owed })}
            placeholder="0"
            keyboardType="decimal-pad"
            hint="Your current outstanding balance."
            error={errors[`card-${c.key}-owed`]}
          />
          <Field
            label="Credit limit (optional)"
            prefix={symbol}
            value={c.limit}
            onChangeText={(limit) => updateCard(c.key, { limit })}
            placeholder="—"
            keyboardType="decimal-pad"
            error={errors[`card-${c.key}-limit`]}
          />
          <IconGrid
            icons={ACCOUNT_ICON_KEYS}
            value={c.icon}
            onChange={(icon) => updateCard(c.key, { icon })}
          />
        </Card>
      ))}
      <View className="flex-row">
        <AddChip
          label="Add credit card"
          onPress={() =>
            setCards((cs) => [
              ...cs,
              {
                key: Date.now(),
                name: "",
                icon: "credit-card",
                owed: "",
                limit: "",
              },
            ])
          }
        />
      </View>

      <Button
        size="lg"
        className="rounded-2xl mt-4"
        onPress={finish}
        isDisabled={saving}
      >
        <ButtonText>{saving ? "Setting up…" : "Finish setup"}</ButtonText>
      </Button>
    </Screen>
  );
}
