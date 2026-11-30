import { newId } from '@/lib/id';

import { getDb } from '../client';
import { notifyDataChanged } from '../events';
import type { Account, AccountType, AccountWithBalance } from '../types';

/**
 * Balance = opening_balance + sign * cash-flow delta, where sign = -1 for
 * credit accounts (their balance is the amount owed).
 */
const BALANCE_SQL = `
  SELECT a.*,
    a.opening_balance + (CASE WHEN a.type = 'credit' THEN -1 ELSE 1 END) * COALESCE((
      SELECT SUM(CASE
        WHEN t.type = 'income' AND t.account_id = a.id THEN t.amount
        WHEN t.type = 'expense' AND t.account_id = a.id THEN -t.amount
        WHEN t.type = 'transfer' AND t.account_id = a.id THEN -t.amount
        WHEN t.type = 'transfer' AND t.to_account_id = a.id THEN t.amount
        ELSE 0 END)
      FROM transactions t
      WHERE t.account_id = a.id OR t.to_account_id = a.id
    ), 0) AS balance,
    (SELECT COUNT(*) FROM transactions t WHERE t.account_id = a.id OR t.to_account_id = a.id) AS txn_count
  FROM accounts a`;

const TYPE_ORDER = `CASE a.type WHEN 'cash' THEN 0 WHEN 'bank' THEN 1 ELSE 2 END`;

export async function listAccounts(opts: { includeArchived?: boolean } = {}): Promise<AccountWithBalance[]> {
  const db = await getDb();
  const where = opts.includeArchived ? '' : 'WHERE a.is_archived = 0';
  return db.getAllAsync<AccountWithBalance>(
    `${BALANCE_SQL} ${where} ORDER BY ${TYPE_ORDER}, a.is_archived, a.sort_order, a.created_at`,
  );
}

export async function getAccount(id: string): Promise<AccountWithBalance | null> {
  const db = await getDb();
  return db.getFirstAsync<AccountWithBalance>(`${BALANCE_SQL} WHERE a.id = ?`, id);
}

export interface AccountInput {
  type: AccountType;
  name: string;
  icon: string;
  opening_balance: number;
  credit_limit: number | null;
}

export async function createAccount(input: AccountInput, opts: { isDefault?: boolean; notify?: boolean } = {}) {
  const db = await getDb();
  const now = Date.now();
  const id = newId();
  const order = await db.getFirstAsync<{ n: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM accounts WHERE type = ?',
    input.type,
  );
  await db.runAsync(
    `INSERT INTO accounts (id, type, name, icon, opening_balance, credit_limit, is_default, is_archived, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
    id,
    input.type,
    input.name.trim(),
    input.icon,
    input.opening_balance,
    input.type === 'credit' ? input.credit_limit : null,
    opts.isDefault ? 1 : 0,
    order?.n ?? 0,
    now,
    now,
  );
  if (opts.notify !== false) notifyDataChanged();
  return id;
}

export async function updateAccount(id: string, input: Omit<AccountInput, 'type'>) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE accounts SET name = ?, icon = ?, opening_balance = ?,
       credit_limit = CASE WHEN type = 'credit' THEN ? ELSE NULL END, updated_at = ?
     WHERE id = ?`,
    input.name.trim(),
    input.icon,
    input.opening_balance,
    input.credit_limit,
    Date.now(),
    id,
  );
  notifyDataChanged();
}

export async function setAccountArchived(id: string, archived: boolean) {
  const db = await getDb();
  const acc = await db.getFirstAsync<Account>('SELECT * FROM accounts WHERE id = ?', id);
  if (!acc) return;
  if (acc.is_default && archived) throw new Error('Default accounts cannot be archived.');
  await db.runAsync('UPDATE accounts SET is_archived = ?, updated_at = ? WHERE id = ?', archived ? 1 : 0, Date.now(), id);
  notifyDataChanged();
}

export async function deleteAccount(id: string): Promise<'deleted' | 'archived'> {
  const db = await getDb();
  const acc = await getAccount(id);
  if (!acc) return 'deleted';
  if (acc.is_default) throw new Error('Default accounts cannot be deleted.');
  if (acc.txn_count > 0) {
    await db.runAsync('UPDATE accounts SET is_archived = 1, updated_at = ? WHERE id = ?', Date.now(), id);
    notifyDataChanged();
    return 'archived';
  }
  await db.runAsync('DELETE FROM accounts WHERE id = ?', id);
  notifyDataChanged();
  return 'deleted';
}
