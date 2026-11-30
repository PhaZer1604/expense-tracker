import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Versioned migrations keyed on `PRAGMA user_version`.
 * Never edit a released migration - append a new one.
 */
const MIGRATIONS: ((db: SQLiteDatabase) => Promise<void>)[] = [migration1];

export async function migrate(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let current = row?.user_version ?? 0;
  while (current < MIGRATIONS.length) {
    const step = MIGRATIONS[current];
    await db.withTransactionAsync(async () => {
      await step(db);
    });
    current += 1;
    // PRAGMA cannot take bound parameters; `current` is an internal integer.
    await db.execAsync(`PRAGMA user_version = ${current}`);
  }
}

type SeedCategory = {
  id: string;
  name: string;
  icon: string;
  color: string;
  children?: { id: string; name: string; icon: string }[];
};

export const OTHER_EXPENSE_ID = 'exp-other';
export const OTHER_INCOME_ID = 'inc-other';

const EXPENSE_SEED: SeedCategory[] = [
  {
    id: 'exp-food',
    name: 'Food',
    icon: 'utensils',
    color: '#3987e5',
    children: [
      { id: 'exp-food-groceries', name: 'Groceries', icon: 'shopping-basket' },
      { id: 'exp-food-dining', name: 'Dining', icon: 'utensils' },
    ],
  },
  {
    id: 'exp-transport',
    name: 'Transport',
    icon: 'car',
    color: '#d95926',
    children: [
      { id: 'exp-transport-fuel', name: 'Fuel', icon: 'fuel' },
      { id: 'exp-transport-transit', name: 'Public transit', icon: 'bus' },
    ],
  },
  {
    id: 'exp-housing',
    name: 'Housing',
    icon: 'home',
    color: '#199e70',
    children: [
      { id: 'exp-housing-rent', name: 'Rent', icon: 'home' },
      { id: 'exp-housing-utilities', name: 'Utilities', icon: 'zap' },
    ],
  },
  { id: 'exp-shopping', name: 'Shopping', icon: 'shopping-bag', color: '#c98500' },
  { id: 'exp-health', name: 'Health', icon: 'heart-pulse', color: '#d55181' },
  { id: 'exp-entertainment', name: 'Entertainment', icon: 'film', color: '#0ca30c' },
  { id: 'exp-bills', name: 'Bills', icon: 'receipt', color: '#9085e9' },
  { id: OTHER_EXPENSE_ID, name: 'Other', icon: 'circle-dashed', color: '#8a8a96' },
];

const INCOME_SEED: SeedCategory[] = [
  { id: 'inc-salary', name: 'Salary', icon: 'briefcase', color: '#3987e5' },
  { id: 'inc-business', name: 'Business', icon: 'store', color: '#d95926' },
  { id: 'inc-interest', name: 'Interest', icon: 'percent', color: '#199e70' },
  { id: 'inc-gifts', name: 'Gifts', icon: 'gift', color: '#c98500' },
  { id: OTHER_INCOME_ID, name: 'Other', icon: 'circle-dashed', color: '#8a8a96' },
];

const LABEL_SEED = [
  { id: 'lbl-recurring', name: 'Recurring', color: '#0EA5E9' },
  { id: 'lbl-reimbursable', name: 'Reimbursable', color: '#22C55E' },
  { id: 'lbl-work', name: 'Work', color: '#6366F1' },
  { id: 'lbl-personal', name: 'Personal', color: '#F59E0B' },
  { id: 'lbl-travel', name: 'Travel', color: '#EC4899' },
];

async function migration1(db: SQLiteDatabase) {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('cash', 'bank', 'credit')),
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      opening_balance INTEGER NOT NULL DEFAULT 0,
      credit_limit INTEGER,
      is_default INTEGER NOT NULL DEFAULT 0,
      is_archived INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      parent_id TEXT REFERENCES categories(id),
      kind TEXT NOT NULL CHECK (kind IN ('expense', 'income')),
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('expense', 'income', 'transfer')),
      amount INTEGER NOT NULL CHECK (amount > 0),
      account_id TEXT NOT NULL REFERENCES accounts(id),
      to_account_id TEXT REFERENCES accounts(id),
      category_id TEXT REFERENCES categories(id),
      note TEXT,
      occurred_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      CHECK (
        (type = 'transfer' AND to_account_id IS NOT NULL AND to_account_id <> account_id AND category_id IS NULL)
        OR (type <> 'transfer' AND to_account_id IS NULL AND category_id IS NOT NULL)
      )
    );
    CREATE INDEX IF NOT EXISTS idx_txn_account ON transactions(account_id);
    CREATE INDEX IF NOT EXISTS idx_txn_to_account ON transactions(to_account_id);
    CREATE INDEX IF NOT EXISTS idx_txn_occurred ON transactions(occurred_at);
    CREATE INDEX IF NOT EXISTS idx_txn_category ON transactions(category_id);

    CREATE TABLE IF NOT EXISTS labels (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE,
      color TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transaction_labels (
      transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
      label_id TEXT NOT NULL REFERENCES labels(id) ON DELETE CASCADE,
      PRIMARY KEY (transaction_id, label_id)
    );
    CREATE INDEX IF NOT EXISTS idx_txn_labels_label ON transaction_labels(label_id);
  `);

  const now = Date.now();
  const insertCategory = async (
    id: string,
    parentId: string | null,
    kind: 'expense' | 'income',
    name: string,
    icon: string,
    color: string,
    order: number,
  ) =>
    db.runAsync(
      `INSERT OR IGNORE INTO categories (id, parent_id, kind, name, icon, color, is_default, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      id,
      parentId,
      kind,
      name,
      icon,
      color,
      order,
      now,
    );

  for (const [kind, seed] of [
    ['expense', EXPENSE_SEED],
    ['income', INCOME_SEED],
  ] as const) {
    for (const [i, c] of seed.entries()) {
      await insertCategory(c.id, null, kind, c.name, c.icon, c.color, i);
      for (const [j, child] of (c.children ?? []).entries()) {
        await insertCategory(child.id, c.id, kind, child.name, child.icon, c.color, j);
      }
    }
  }

  for (const l of LABEL_SEED) {
    await db.runAsync(
      'INSERT OR IGNORE INTO labels (id, name, color, is_default, created_at) VALUES (?, ?, ?, 1, ?)',
      l.id,
      l.name,
      l.color,
      now,
    );
  }
}
