import { newId } from '@/lib/id';

import { getDb } from '../client';
import { notifyDataChanged } from '../events';
import type { TransactionInput, TransactionType, TransactionView } from '../types';

type Row = Omit<TransactionView, 'labels'> & { labels_json: string | null };

const VIEW_SQL = `
  SELECT t.*,
    a.name AS account_name, a.icon AS account_icon,
    ta.name AS to_account_name,
    c.name AS category_name, c.icon AS category_icon, c.color AS category_color,
    p.name AS parent_category_name,
    (SELECT json_group_array(json_object('id', l.id, 'name', l.name, 'color', l.color))
       FROM transaction_labels tl JOIN labels l ON l.id = tl.label_id
       WHERE tl.transaction_id = t.id) AS labels_json
  FROM transactions t
  JOIN accounts a ON a.id = t.account_id
  LEFT JOIN accounts ta ON ta.id = t.to_account_id
  LEFT JOIN categories c ON c.id = t.category_id
  LEFT JOIN categories p ON p.id = c.parent_id`;

function toView(row: Row): TransactionView {
  const { labels_json, ...rest } = row;
  let labels: TransactionView['labels'] = [];
  if (labels_json) {
    try {
      labels = JSON.parse(labels_json);
    } catch {
      labels = [];
    }
  }
  return { ...rest, labels };
}

export interface TransactionFilter {
  from?: number;
  to?: number;
  accountId?: string | null;
  type?: TransactionType | null;
  labelId?: string | null;
  limit?: number;
}

export async function listTransactions(filter: TransactionFilter = {}): Promise<TransactionView[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (filter.from != null) {
    where.push('t.occurred_at >= ?');
    params.push(filter.from);
  }
  if (filter.to != null) {
    where.push('t.occurred_at < ?');
    params.push(filter.to);
  }
  if (filter.accountId) {
    where.push('(t.account_id = ? OR t.to_account_id = ?)');
    params.push(filter.accountId, filter.accountId);
  }
  if (filter.type) {
    where.push('t.type = ?');
    params.push(filter.type);
  }
  if (filter.labelId) {
    where.push('EXISTS (SELECT 1 FROM transaction_labels x WHERE x.transaction_id = t.id AND x.label_id = ?)');
    params.push(filter.labelId);
  }
  let sql = VIEW_SQL;
  if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
  sql += ' ORDER BY t.occurred_at DESC, t.created_at DESC';
  if (filter.limit) {
    sql += ' LIMIT ?';
    params.push(filter.limit);
  }
  const rows = await db.getAllAsync<Row>(sql, params);
  return rows.map(toView);
}

export async function getTransaction(id: string): Promise<TransactionView | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Row>(`${VIEW_SQL} WHERE t.id = ?`, id);
  return row ? toView(row) : null;
}

function validate(input: TransactionInput) {
  if (!Number.isInteger(input.amount) || input.amount <= 0) throw new Error('Enter an amount greater than zero.');
  if (!input.account_id) throw new Error('Choose an account.');
  if (input.type === 'transfer') {
    if (!input.to_account_id) throw new Error('Choose the account to transfer to.');
    if (input.to_account_id === input.account_id) throw new Error('Choose two different accounts.');
  } else if (!input.category_id) {
    throw new Error('Choose a category.');
  }
}

function normalize(input: TransactionInput): TransactionInput {
  const isTransfer = input.type === 'transfer';
  return {
    ...input,
    to_account_id: isTransfer ? input.to_account_id : null,
    category_id: isTransfer ? null : input.category_id,
    note: input.note?.trim() ? input.note.trim() : null,
    label_ids: Array.from(new Set(input.label_ids)),
  };
}

export async function createTransaction(raw: TransactionInput): Promise<string> {
  const input = normalize(raw);
  validate(input);
  const db = await getDb();
  const id = newId();
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO transactions (id, type, amount, account_id, to_account_id, category_id, note, occurred_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      input.type,
      input.amount,
      input.account_id,
      input.to_account_id,
      input.category_id,
      input.note,
      input.occurred_at,
      now,
      now,
    );
    for (const labelId of input.label_ids) {
      await db.runAsync('INSERT OR IGNORE INTO transaction_labels (transaction_id, label_id) VALUES (?, ?)', id, labelId);
    }
  });
  notifyDataChanged();
  return id;
}

export async function updateTransaction(id: string, raw: TransactionInput) {
  const input = normalize(raw);
  validate(input);
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE transactions SET type = ?, amount = ?, account_id = ?, to_account_id = ?, category_id = ?,
         note = ?, occurred_at = ?, updated_at = ? WHERE id = ?`,
      input.type,
      input.amount,
      input.account_id,
      input.to_account_id,
      input.category_id,
      input.note,
      input.occurred_at,
      Date.now(),
      id,
    );
    await db.runAsync('DELETE FROM transaction_labels WHERE transaction_id = ?', id);
    for (const labelId of input.label_ids) {
      await db.runAsync('INSERT OR IGNORE INTO transaction_labels (transaction_id, label_id) VALUES (?, ?)', id, labelId);
    }
  });
  notifyDataChanged();
}

export async function deleteTransaction(id: string) {
  const db = await getDb();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', id);
  notifyDataChanged();
}

export async function countTransactions(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM transactions');
  return row?.n ?? 0;
}
