import { getDb } from '../client';
import { notifyDataChanged } from '../events';
import { createAccount, type AccountInput } from './accounts';
import { setValue } from './settings';

export interface OnboardingInput {
  currency: string;
  cash: { opening_balance: number };
  bank: { name: string; icon: string; opening_balance: number };
  creditCards: { name: string; icon: string; opening_balance: number; credit_limit: number | null }[];
}

/** Creates the default accounts and marks onboarding complete, atomically. */
export async function completeOnboarding(input: OnboardingInput) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await setValue('currency', input.currency, false);
    const cash: AccountInput = {
      type: 'cash',
      name: 'Cash',
      icon: 'wallet',
      opening_balance: input.cash.opening_balance,
      credit_limit: null,
    };
    await createAccount(cash, { isDefault: true, notify: false });
    await createAccount(
      { type: 'bank', name: input.bank.name || 'Bank', icon: input.bank.icon, opening_balance: input.bank.opening_balance, credit_limit: null },
      { isDefault: true, notify: false },
    );
    for (const card of input.creditCards) {
      await createAccount(
        { type: 'credit', name: card.name, icon: card.icon, opening_balance: card.opening_balance, credit_limit: card.credit_limit },
        { notify: false },
      );
    }
    await setValue('onboarding_complete', '1', false);
  });
  notifyDataChanged();
}
