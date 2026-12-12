# EXP — Local Database Schema (phase 1)

- **Engine:** SQLite via `expo-sqlite`. The database file is `exp.db`. The schema is native only; the web build has no local database.
- **Migrations:** versioned with `PRAGMA user_version`. The code is in `src/db/migrations.ts`.
- **Connection:** opened in `src/db/client.ts` with `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL`. There is one shared connection, and `eraseDatabase()` deletes the file and recreates it.
- **Change notifications:** every repository write calls `notifyDataChanged()` (`src/db/events.ts`), and `useQuery` re-runs its query.
- **Category colours:** stored as the dark-mode step of the validated chart palette (`src/theme/chart-colors.ts`). `chartColor()` maps it to the light-mode step when needed.

## Conventions

- Primary keys are UUID strings from `expo-crypto` `randomUUID()`.
- **Money** is an `INTEGER` count of **minor units** (for example paise or cents) in the single currency the user chose.
- **Timestamps** are `INTEGER` epoch milliseconds.
- Booleans are `INTEGER` 0 or 1.

## Tables

### `accounts`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | TEXT PK | UUID |
| `type` | TEXT NOT NULL | `'cash'`, `'bank'` or `'credit'` |
| `name` | TEXT NOT NULL | User-chosen name. No account or card numbers are stored. |
| `icon` | TEXT NOT NULL | Key into the app's account icon set (see `src/lib/icons.ts`) |
| `opening_balance` | INTEGER NOT NULL | Cash and bank: the money held. Credit: the amount **owed**. |
| `credit_limit` | INTEGER NULL | Credit cards only; optional |
| `is_default` | INTEGER NOT NULL | 1 for the seeded Cash and the first Bank account. These cannot be deleted. |
| `is_archived` | INTEGER NOT NULL | 1 means the account is hidden from pickers but kept in history |
| `sort_order` | INTEGER NOT NULL | |
| `created_at` | INTEGER NOT NULL | |
| `updated_at` | INTEGER NOT NULL | |

### `categories`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | TEXT PK | Seeded rows use stable ids such as `exp-food` |
| `parent_id` | TEXT NULL FK → categories.id | NULL for a top-level category; otherwise a subcategory |
| `kind` | TEXT NOT NULL | `'expense'` or `'income'` |
| `name` | TEXT NOT NULL | |
| `icon` | TEXT NOT NULL | Icon key |
| `color` | TEXT NOT NULL | Hex color used in the chart and in chips |
| `is_default` | INTEGER NOT NULL | 1 means it cannot be deleted |
| `sort_order` | INTEGER NOT NULL | |
| `created_at` | INTEGER NOT NULL | |

### `transactions`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | TEXT PK | |
| `type` | TEXT NOT NULL | `'expense'`, `'income'` or `'transfer'` |
| `amount` | INTEGER NOT NULL | Must be greater than 0 (CHECK) |
| `account_id` | TEXT NOT NULL FK → accounts.id | The source account (for a transfer, the account money leaves) |
| `to_account_id` | TEXT NULL FK → accounts.id | Transfers only; must differ from `account_id` |
| `category_id` | TEXT NULL FK → categories.id | Required for expense and income; NULL for transfers |
| `note` | TEXT NULL | |
| `occurred_at` | INTEGER NOT NULL | When the transaction happened |
| `created_at` | INTEGER NOT NULL | |
| `updated_at` | INTEGER NOT NULL | |

Indexes: `account_id`, `to_account_id`, `occurred_at`, `category_id`.

### `labels`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | TEXT PK | |
| `name` | TEXT NOT NULL UNIQUE COLLATE NOCASE | |
| `color` | TEXT NOT NULL | |
| `is_default` | INTEGER NOT NULL | Predefined labels: Recurring, Reimbursable, Work, Personal, Travel |
| `created_at` | INTEGER NOT NULL | |

### `transaction_labels` (many-to-many)

| Column | Type | Notes |
| --- | --- | --- |
| `transaction_id` | TEXT FK → transactions.id ON DELETE CASCADE | |
| `label_id` | TEXT FK → labels.id ON DELETE CASCADE | |

The primary key is (`transaction_id`, `label_id`). Deleting a label removes it from its transactions but keeps the transactions.

### `settings` (key/value)

| Key | Value |
| --- | --- |
| `currency` | ISO 4217 code, for example `INR` |
| `onboarding_complete` | `'1'` once onboarding is finished |
| `theme` | JSON `{ "accent": "blue" \| "violet" \| "ocean" \| "emerald" \| "sunset" \| "rose", "base": "midnight" \| "graphite" \| "black" \| "cloud" \| "paper" \| "white", "font": "system" \| "public-sans" \| "roboto" \| "oxanium" }`. Older saves with `mode` map to `cloud` (light) or `midnight`. |

## Derived balances

Balances are **not stored**. They are computed as `opening_balance + delta`, and the delta for each account depends on its type:

| Transaction | Cash or bank account | Credit account (amount owed) |
| --- | --- | --- |
| Expense from the account | − amount | + amount |
| Income into the account | + amount | − amount (refund or credit) |
| Transfer **out** (`account_id`) | − amount | + amount (for example a cash advance) |
| Transfer **in** (`to_account_id`) | + amount | − amount (bill payment) |

The net worth is the sum of cash and bank balances minus the sum of credit balances owed.

## Delete rules

- **Default** accounts and categories cannot be deleted. The repositories enforce this.
- **Custom account:** it is archived if it has transactions, and deleted otherwise.
- **Custom category:**
  - Its transactions move to the parent category, or to the default "Other" of the same kind if it has no parent.
  - Its subcategories go to the same target.
  - All of this runs inside one SQL transaction.
- **Label:** deleted, and it is removed from transactions by the cascade.

## Seed data (migration 1)

- **Expense categories:** Food (Groceries, Dining), Transport (Fuel, Public transit), Housing (Rent, Utilities), Shopping, Health, Entertainment, Bills, Other.
- **Income categories:** Salary, Business, Interest, Gifts, Other.
- **Labels:** Recurring, Reimbursable, Work, Personal, Travel.
- **Accounts** are created at the end of onboarding, not in the migration: Cash (default) and one Bank account (default), plus any credit cards added there.

## Phase 2 (not built)

Supabase will hold the user profile, groups, split expenses and the synced theme preference. Local transactions stay on the device unless the user splits one.
