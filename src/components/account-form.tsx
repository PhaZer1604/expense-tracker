import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Field, IconGrid, Segmented } from '@/components/controls';
import { errorMessage, useConfirm, useNotify } from '@/components/feedback';
import { GlassSurface } from '@/components/glass';
import { Screen, ScreenHeader, SectionTitle } from '@/components/screen';
import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { createAccount, deleteAccount, setAccountArchived, updateAccount } from '@/db/repos/accounts';
import type { AccountType, AccountWithBalance } from '@/db/types';
import { ACCOUNT_ICON_KEYS, DEFAULT_ACCOUNT_ICON } from '@/lib/icons';
import { currencySymbol, formatMoney, minorToInput, parseMoney } from '@/lib/money';
import { useApp } from '@/providers/app-provider';

const TYPE_LABEL: Record<AccountType, string> = { cash: 'Cash', bank: 'Bank account', credit: 'Credit card' };

export function AccountForm({ existing }: { existing?: AccountWithBalance }) {
  const { currency } = useApp();
  const notify = useNotify();
  const { confirm, dialog } = useConfirm();
  const symbol = currencySymbol(currency);

  const [type, setType] = useState<AccountType>(existing?.type ?? 'bank');
  const [name, setName] = useState(existing?.name ?? '');
  const [icon, setIcon] = useState(existing?.icon ?? DEFAULT_ACCOUNT_ICON.bank);
  const [opening, setOpening] = useState(existing ? minorToInput(existing.opening_balance, currency) : '');
  const [limit, setLimit] = useState(existing?.credit_limit != null ? minorToInput(existing.credit_limit, currency) : '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const isCredit = type === 'credit';

  const changeType = (t: AccountType) => {
    if (icon === DEFAULT_ACCOUNT_ICON[type]) setIcon(DEFAULT_ACCOUNT_ICON[t]);
    setType(t);
  };

  const save = async () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Name is required.';
    const openingMinor = opening.trim() ? parseMoney(opening, currency, { allowNegative: !isCredit }) : 0;
    if (openingMinor == null) errs.opening = 'Enter a valid amount.';
    const limitMinor = isCredit && limit.trim() ? parseMoney(limit, currency) : null;
    if (isCredit && limit.trim() && limitMinor == null) errs.limit = 'Enter a valid amount.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const input = { name, icon, opening_balance: openingMinor ?? 0, credit_limit: limitMinor };
      if (existing) await updateAccount(existing.id, input);
      else await createAccount({ ...input, type });
      router.back();
    } catch (e) {
      notify('Could not save account', errorMessage(e), 'error');
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    const willArchive = existing.txn_count > 0;
    confirm({
      title: willArchive ? 'Archive account?' : 'Delete account?',
      message: willArchive
        ? `“${existing.name}” has ${existing.txn_count} transaction(s), so it will be archived: hidden from pickers but kept in your history. You can restore it any time.`
        : `“${existing.name}” will be permanently deleted.`,
      confirmLabel: willArchive ? 'Archive' : 'Delete',
      destructive: true,
      onConfirm: async () => {
        try {
          const result = await deleteAccount(existing.id);
          notify(result === 'archived' ? 'Account archived' : 'Account deleted', undefined, 'success');
          router.back();
        } catch (e) {
          notify('Could not remove account', errorMessage(e), 'error');
        }
      },
    });
  };

  return (
    <Screen modal header={<ScreenHeader back title={existing ? 'Edit account' : 'New account'} subtitle={existing ? TYPE_LABEL[existing.type] : undefined} />}>
      {!existing ? (
        <Segmented<AccountType>
          value={type}
          onChange={changeType}
          options={[
            { value: 'bank', label: 'Bank account' },
            { value: 'credit', label: 'Credit card' },
          ]}
        />
      ) : null}

      {existing ? (
        <GlassSurface className="gap-1 p-5">
          <Text className="text-muted-foreground text-xs font-semibold uppercase tracking-widest">{isCredit ? 'Currently owed' : 'Current balance'}</Text>
          <Text className="text-foreground text-3xl font-bold">{formatMoney(existing.balance, currency)}</Text>
          <Text className="text-muted-foreground text-xs">
            Opening balance plus {existing.txn_count} transaction(s). Change the opening balance below to correct it.
          </Text>
        </GlassSurface>
      ) : null}

      <GlassSurface className="gap-4 p-4">
        <Field label="Name" value={name} onChangeText={setName} placeholder={isCredit ? 'e.g. Travel card' : 'e.g. Salary account'} error={errors.name} maxLength={40} />
        <Field
          label={isCredit ? 'Opening amount owed' : 'Opening balance'}
          prefix={symbol}
          value={opening}
          onChangeText={setOpening}
          placeholder="0"
          keyboardType={isCredit ? 'decimal-pad' : 'numbers-and-punctuation'}
          error={errors.opening}
          hint={isCredit ? 'Outstanding amount when you started tracking.' : 'Balance when you started tracking. Use a minus sign if overdrawn.'}
        />
        {isCredit ? (
          <Field label="Credit limit (optional)" prefix={symbol} value={limit} onChangeText={setLimit} placeholder="—" keyboardType="decimal-pad" error={errors.limit} />
        ) : null}
      </GlassSurface>

      <SectionTitle>Icon</SectionTitle>
      <GlassSurface className="p-4">
        <IconGrid icons={ACCOUNT_ICON_KEYS} value={icon} onChange={setIcon} />
      </GlassSurface>

      <Button size="lg" className="rounded-2xl mt-2" onPress={save} isDisabled={saving}>
        <ButtonText>{saving ? 'Saving…' : existing ? 'Save changes' : 'Add account'}</ButtonText>
      </Button>

      {existing && existing.is_archived ? (
        <Button
          variant="outline"
          className="rounded-2xl"
          onPress={async () => {
            await setAccountArchived(existing.id, false);
            notify('Account restored', undefined, 'success');
          }}
        >
          <ButtonText>Restore account</ButtonText>
        </Button>
      ) : null}

      {existing && !existing.is_default && !existing.is_archived ? (
        <Button variant="ghost" className="rounded-2xl" onPress={remove}>
          <ButtonText className="text-destructive">{existing.txn_count > 0 ? 'Archive account' : 'Delete account'}</ButtonText>
        </Button>
      ) : null}
      {existing?.is_default ? (
        <View className="px-2">
          <Text className="text-muted-foreground text-xs text-center">This is a default account and can&apos;t be deleted. You can rename it or change its icon.</Text>
        </View>
      ) : null}
      {dialog}
    </Screen>
  );
}
