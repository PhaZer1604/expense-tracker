import { Trash } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { BottomPanel, type BottomPanelHandle } from '@/components/bottom-panel';
import { AddChip, Chip, ChipRow, Field, Segmented } from '@/components/controls';
import { DateField } from '@/components/date-field';
import { errorMessage, useConfirm, useNotify } from '@/components/feedback';
import { SectionTitle } from '@/components/screen';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { listAccounts } from '@/db/repos/accounts';
import { listCategoryTree } from '@/db/repos/categories';
import { createLabel, listLabels } from '@/db/repos/labels';
import { createTransaction, deleteTransaction, updateTransaction } from '@/db/repos/transactions';
import type { AccountWithBalance, TransactionType, TransactionView } from '@/db/types';
import { useQuery } from '@/hooks/use-query';
import { currencySymbol, minorToInput, parseMoney } from '@/lib/money';
import { useApp } from '@/providers/app-provider';

interface Props {
  /** Existing transaction when editing. */
  existing?: TransactionView;
}

export function TransactionForm({ existing }: Props) {
  const { currency, palette } = useApp();
  const notify = useNotify();
  const { confirm, dialog } = useConfirm();
  const panel = useRef<BottomPanelHandle>(null);

  const [type, setType] = useState<TransactionType>(existing?.type ?? 'expense');
  const [amount, setAmount] = useState(existing ? minorToInput(existing.amount, currency) : '');
  const [accountId, setAccountId] = useState<string | null>(existing?.account_id ?? null);
  const [toAccountId, setToAccountId] = useState<string | null>(existing?.to_account_id ?? null);
  const [categoryId, setCategoryId] = useState<string | null>(existing?.category_id ?? null);
  const [labelIds, setLabelIds] = useState<string[]>(existing?.labels.map((l) => l.id) ?? []);
  const [note, setNote] = useState(existing?.note ?? '');
  const [occurredAt, setOccurredAt] = useState(() => existing?.occurred_at ?? Date.now());
  const [newLabel, setNewLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const accounts = useQuery('form-accounts', () => listAccounts({ includeArchived: true }));
  const kind = type === 'income' ? 'income' : 'expense';
  const tree = useQuery(`form-cats-${kind}`, () => listCategoryTree(kind));
  const labels = useQuery('form-labels', listLabels);

  // Archived accounts are hidden unless this transaction already uses them.
  const usable = (accounts.data ?? []).filter(
    (a) => !a.is_archived || a.id === existing?.account_id || a.id === existing?.to_account_id,
  );
  const fromAccount = accountId ?? usable[0]?.id ?? null;

  const roots = tree.data ?? [];
  const selectedRoot = roots.find((r) => r.id === categoryId || r.children.some((c) => c.id === categoryId));

  const changeType = (t: TransactionType) => {
    setType(t);
    // Category kinds differ between expense and income; transfers have none.
    if ((t === 'income') !== (type === 'income') || t === 'transfer') setCategoryId(null);
  };

  const toggleLabel = (id: string) => setLabelIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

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
      notify('Could not add label', errorMessage(e), 'error');
    }
  };

  const draft = JSON.stringify([type, amount, accountId, toAccountId, categoryId, labelIds, note, occurredAt, newLabel]);
  const [initialDraft] = useState(draft);

  const requestClose = () => {
    if (saving) return;
    if (draft === initialDraft) {
      panel.current?.close();
      return;
    }
    confirm({
      title: existing ? 'Discard changes?' : 'Discard transaction?',
      message: existing ? 'Your changes won’t be saved.' : 'What you entered won’t be saved.',
      confirmLabel: 'Discard',
      destructive: true,
      onConfirm: () => panel.current?.close(),
    });
  };

  const save = async () => {
    const minor = parseMoney(amount, currency);
    if (minor == null || minor <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    setError(null);
    setSaving(true);
    const input = {
      type,
      amount: minor,
      account_id: fromAccount ?? '',
      to_account_id: type === 'transfer' ? toAccountId : null,
      category_id: type === 'transfer' ? null : categoryId,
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

  const remove = () =>
    confirm({
      title: 'Delete transaction?',
      message: 'This removes it permanently and updates your account balances.',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        if (!existing) return;
        await deleteTransaction(existing.id);
        panel.current?.close();
      },
    });

  return (
    <BottomPanel
      ref={panel}
      title={existing ? 'Edit transaction' : 'New transaction'}
      onRequestClose={requestClose}
      right={
        existing ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Delete transaction" hitSlop={10} onPress={remove} className="h-10 w-10 items-center justify-center rounded-full bg-destructive/15">
            <Trash size={18} color={palette.destructive} />
          </Pressable>
        ) : null
      }
      footer={
        <View className="gap-2">
          {error ? (
            <Text accessibilityLiveRegion="polite" className="text-destructive text-sm text-center">
              {error}
            </Text>
          ) : null}
          <Button size="lg" className="h-12 rounded-2xl" onPress={save} isDisabled={saving}>
            <ButtonText className="text-base">{saving ? 'Saving…' : existing ? 'Save changes' : 'Add transaction'}</ButtonText>
          </Button>
        </View>
      }
    >
      <Segmented<TransactionType>
        value={type}
        onChange={changeType}
        options={[
          { value: 'expense', label: 'Expense' },
          { value: 'income', label: 'Income' },
          { value: 'transfer', label: 'Transfer' },
        ]}
      />

      <View className="flex-row items-center justify-center">
        <Text className="text-muted-foreground text-3xl mr-1">{currencySymbol(currency)}</Text>
        <TextInput
          value={amount}
          onChangeText={setAmount}
          placeholder="0"
          placeholderTextColor={palette.muted}
          selectionColor={palette.primary}
          keyboardType="decimal-pad"
          autoFocus={!existing}
          accessibilityLabel="Amount"
          style={{ color: palette.foreground, fontSize: 44, fontWeight: '700', minWidth: 80, textAlign: 'center', padding: 0 }}
        />
      </View>

      <SectionTitle>{type === 'transfer' ? 'From account' : type === 'income' ? 'Into account' : 'Paid from'}</SectionTitle>
      <AccountPicker accounts={usable} value={fromAccount} onChange={setAccountId} />

      {type === 'transfer' ? (
        <>
          <SectionTitle>To account</SectionTitle>
          <AccountPicker accounts={usable.filter((a) => a.id !== fromAccount)} value={toAccountId} onChange={setToAccountId} />
          <Text className="text-muted-foreground text-xs">
            Tip: paying a credit card bill is a transfer from your bank to the card. Transfers don&apos;t count as spending.
          </Text>
        </>
      ) : (
        <>
          <SectionTitle>Category</SectionTitle>
          <ChipRow wrap={false}>
            {roots.map((r) => (
              <Chip key={r.id} label={r.name} icon={r.icon} color={r.color} selected={selectedRoot?.id === r.id} onPress={() => setCategoryId(r.id)} />
            ))}
          </ChipRow>
          {selectedRoot?.children.length ? (
            <>
              <SectionTitle>Subcategory</SectionTitle>
              <ChipRow wrap={false}>
                {selectedRoot.children.map((c) => (
                  <Chip key={c.id} label={c.name} icon={c.icon} color={c.color} selected={categoryId === c.id} onPress={() => setCategoryId(categoryId === c.id ? selectedRoot.id : c.id)} />
                ))}
              </ChipRow>
            </>
          ) : null}
        </>
      )}

      <SectionTitle>Labels</SectionTitle>
      <ChipRow wrap={false}>
        {(labels.data ?? []).map((l) => (
          <Chip key={l.id} label={l.name} color={l.color} selected={labelIds.includes(l.id)} onPress={() => toggleLabel(l.id)} />
        ))}
        {newLabel === null ? <AddChip label="New label" onPress={() => setNewLabel('')} /> : null}
      </ChipRow>
      {newLabel !== null ? (
        <View className="flex-row items-end gap-2">
          <View className="flex-1">
            <Field label="New label" value={newLabel} onChangeText={setNewLabel} placeholder="e.g. Groceries run" autoFocus onSubmitEditing={addLabel} returnKeyType="done" />
          </View>
          <Button className="rounded-2xl h-12" onPress={addLabel}>
            <ButtonText>Add</ButtonText>
          </Button>
        </View>
      ) : null}

      <View className="flex-row gap-2">
        <View className="flex-1">
          <DateField label="Date" value={occurredAt} onChange={setOccurredAt} />
        </View>
        <View className="flex-1">
          <DateField label="Time" mode="time" value={occurredAt} onChange={setOccurredAt} />
        </View>
      </View>
      <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder="What was it for?" maxLength={200} />

      {dialog}
    </BottomPanel>
  );
}

/** One row of accounts that swipes sideways, starting at the selected one. */
function AccountPicker({ accounts, value, onChange }: { accounts: AccountWithBalance[]; value: string | null; onChange: (id: string) => void }) {
  const row = useRef<ComponentRef<typeof ScrollView>>(null);
  const positioned = useRef(false);
  return (
    <ScrollView
      ref={row}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      // Bleeds through the panel's side padding.
      style={{ marginHorizontal: -20, flexGrow: 0 }}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
    >
      {accounts.map((a) => (
        <View
          key={a.id}
          onLayout={(e) => {
            if (a.id !== value || positioned.current) return;
            positioned.current = true;
            row.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 60), animated: false });
          }}
        >
          <Chip label={a.name} icon={a.icon} selected={a.id === value} onPress={() => onChange(a.id)} />
        </View>
      ))}
    </ScrollView>
  );
}
