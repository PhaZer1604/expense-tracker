import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { listAccounts } from '@/db/repos/accounts';
import { listTransactions } from '@/db/repos/transactions';

import { minorToInput } from './money';

/** Quote a CSV cell and neutralise spreadsheet formula injection. */
function cell(value: string | number | null | undefined): string {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s) && typeof value === 'string') s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function iso(ms: number) {
  return new Date(ms).toISOString();
}

/** Builds a CSV of all transactions and opens the share sheet. */
export async function exportTransactionsCsv(currency: string): Promise<void> {
  const [txns, accounts] = await Promise.all([listTransactions(), listAccounts({ includeArchived: true })]);
  const accountType = new Map(accounts.map((a) => [a.id, a.type]));

  const header = ['date', 'type', 'amount', 'currency', 'account', 'account_type', 'to_account', 'category', 'subcategory', 'labels', 'note'];
  const lines = [header.join(',')];
  for (const t of txns) {
    const isSub = !!t.parent_category_name;
    lines.push(
      [
        iso(t.occurred_at),
        t.type,
        minorToInput(t.amount, currency),
        currency,
        t.account_name,
        accountType.get(t.account_id) ?? '',
        t.to_account_name,
        isSub ? t.parent_category_name : t.category_name,
        isSub ? t.category_name : '',
        t.labels.map((l) => l.name).join('; '),
        t.note,
      ]
        .map(cell)
        .join(','),
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const file = new File(Paths.cache, `exp-transactions-${stamp}.csv`);
  if (file.exists) file.delete();
  file.create();
  await file.write(lines.join('\n'));

  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    UTI: 'public.comma-separated-values-text',
    dialogTitle: 'Export EXP transactions',
  });
}
