# EXP — App Flow

## Platform gating

```
App launch
├── Web ───────────────► /login (the only route reachable; every other URL redirects here)
└── Android / iOS
    ├── onboarding_complete != 1 ─► /onboarding → /onboarding/currency → /onboarding/balances
    └── onboarding_complete == 1 ─► /(tabs) (Home)
```

The gating is done in `src/app/_layout.tsx` with `Stack.Protected` guards. On web, `src/db/client.web.ts` stubs out the database, so `expo-sqlite` is never bundled.

## Route map (`src/app/`)

| Route | Screen | Platform |
| --- | --- | --- |
| `login` | Email and password login. Phase 1 is UI only ("online features coming soon"). | Web |
| `onboarding/index` | Welcome screen and privacy notice | Native |
| `onboarding/currency` | Pick a currency | Native |
| `onboarding/balances` | Cash balance, default Bank (name, icon, balance), optional credit cards | Native |
| `(tabs)/index` | **Home**: net worth, horizontal accounts carousel with balances, recent transactions, add (FAB) | Native |
| `(tabs)/transactions` | **Transactions**: grouped by day, filtered by month, account, type and label | Native |
| `(tabs)/analytics` | **Analytics**: month switcher, Expense/Income toggle, donut chart with drill-down | Native |
| `(tabs)/settings` | **Settings** hub | Native |
| `transaction/new` | Add a transaction (bottom panel, 75% of the screen) | Native |
| `transaction/[id]` | Edit or delete a transaction (bottom panel, 75% of the screen) | Native |
| `accounts/index` | Manage accounts | Native |
| `accounts/new` | Add a bank account or credit card | Native |
| `accounts/[id]` | Edit an account (name, icon, balance, limit), archive or delete it | Native |
| `categories/index` | Manage categories and subcategories | Native |
| `categories/[id]` | Edit or delete a category, or add a subcategory | Native |
| `labels/index` | Manage labels | Native |
| `settings/appearance` | Accent color, background base and font | Native |
| `settings/privacy` | Privacy notice | Native |
| `settings/currency` | Change currency (only before the first transaction) | Native |
| `+not-found` | Redirects unknown URLs: `/login` on web, Home on native | All |

## Data layer (native only)

All SQL lives in `src/db/`. Screens call repository functions and write no SQL of their own. Table definitions and balance rules are in [Schema.md](Schema.md).

| File | Role |
| --- | --- |
| `types.ts` | Data shapes: table rows, `AccountWithBalance`, `TransactionView`, `TransactionInput`, `ThemeSettings` and `DEFAULT_THEME` |
| `client.ts` | Opens the single shared connection (`getDb()`) and erases the database (`eraseDatabase()`) |
| `client.web.ts` | Web stand-in: database calls fail and `isDatabaseSupported` is `false`, so `expo-sqlite` isn't bundled |
| `migrations.ts` | Versioned schema changes and default categories and labels |
| `events.ts` | "Data changed" signal used to refresh screens |
| `repos/` | Queries, grouped by topic |

### Layers

```
Screens and components   src/app, src/components, src/providers
   │ reads: useQuery(key, repoFunction)      src/hooks/use-query.ts
   │ writes: call the repo function directly
   ▼
Repositories             src/db/repos
   ▼
getDb()                  src/db/client.ts
   ▼
SQLite (exp.db)

After a write: notifyDataChanged() → useQuery re-runs     src/db/events.ts
```

### Opening the database
The database opens on the first `getDb()` call, which at launch comes from `AppProvider` loading the settings.

1. Open `exp.db`.
2. Turn on WAL mode and foreign keys.
3. Run pending migrations, based on `PRAGMA user_version`.
4. Return the connection. Later and simultaneous calls share it.

If opening fails, the cached promise is cleared, so the next call tries again.

### Read flow
1. A screen calls `useQuery(key, fetcher)`. The `key` must describe all the query's inputs, such as the month and filters.
2. The fetcher calls a repository function, which runs the SQL and returns typed results.
3. The query runs again when the key changes or after any repository write. For the same key, the previous data stays on screen while it reloads.

### Write flow
1. A screen or component calls a repository function.
2. The repository checks the rules (for example, that a default account isn't being deleted) and writes using `?` parameters. Writes with several steps usually run inside one SQL transaction.
3. It calls `notifyDataChanged()`.
4. Every mounted `useQuery` runs again, so balances, lists and charts update without manual refreshing.

A new write function **must** call `notifyDataChanged()`, or screens keep showing old data.

Example, saving a new transaction:

```
TransactionForm
  → createTransaction(input)
      normalize()             trim the note, remove duplicate labels, clear fields the type doesn't use
      validate()              amount, accounts, category
      SQL transaction         insert into transactions and transaction_labels
      notifyDataChanged()
  → Home, Activity and Insights queries re-run
```

Balances are never written. `repos/accounts.ts` calculates them from the opening balance and the transactions on every read.

### Repositories and their callers

| Repository | Functions (main ones) | Used by |
| --- | --- | --- |
| `accounts` | `listAccounts`, `getAccount`, `createAccount`, `updateAccount`, `setAccountArchived`, `deleteAccount` | Home, Activity, accounts screens, account form, transaction form, CSV export |
| `transactions` | `listTransactions`, `getTransaction`, `createTransaction`, `updateTransaction`, `deleteTransaction`, `countTransactions` | Home, Activity, transaction form and edit screen, Settings, CSV export |
| `categories` | `listCategoryTree`, `listCategories`, `getCategory`, `createCategory`, `updateCategory`, `deleteCategory`, `countCategoryUsage` | Category screens, transaction form |
| `labels` | `listLabels`, `createLabel`, `renameLabel`, `deleteLabel` | Labels screen, Activity filters, transaction form |
| `analytics` | `getMonthSummary`, `getTopLevelTotals`, `getSubcategoryTotals` | Home, Insights |
| `settings` | `getAppSettings`, `saveTheme`, `setCurrency` | `AppProvider`, currency settings |
| `onboarding` | `completeOnboarding` | Onboarding balances screen |

Settings also calls `eraseDatabase()` from `client.ts` directly.

### Known limitations
- The repository and database don't check that a transaction's category matches its type (expense or income). Only the form enforces this.
- A migration's version number is saved after its changes are committed. If the app closes in between, the step runs again, so each migration must be safe to repeat until this is fixed.
- `withTransactionAsync` doesn't isolate transactions: another query running at the same time can become part of one.

## Core flows

### Onboarding (first launch)
1. Welcome screen, with a privacy notice saying data stays on this device. Tap **Get started**.
2. Pick a currency.
3. Enter balances:
   - Cash opening balance.
   - Bank name, icon and balance.
   - Optionally, add credit cards (name, icon, amount owed, limit).
4. Tap **Finish**. This creates the accounts, sets `onboarding_complete = 1`, and opens Home.

### Add a transaction
1. On Home, tap the **+** FAB (or tap **+** on the Transactions tab).
2. Pick a type: Expense, Income or Transfer.
3. Fill in:
   - Amount.
   - Account, plus **To account** for a transfer.
   - Category, then subcategory (not for transfers).
   - Labels (pick existing ones or tap **+ New label**).
   - Date and note.
4. **Add transaction** closes the panel. Closing it any other way (✕, swipe down, tap outside, Android back) asks before discarding what was entered. Every repository write calls `notifyDataChanged()` (`src/db/events.ts`), so `useQuery` re-runs and balances, lists and analytics refresh automatically.

### Edit or delete a transaction
Tap a row in any list to open `transaction/[id]`. **Save** updates it; **Delete** asks for confirmation. Balances are recalculated because they are derived.

### Manage accounts
Settings → Accounts lets the user add, rename, change the icon, edit the opening balance or limit, and archive or delete. The default Cash and Bank accounts show no delete button.

### Manage categories
Settings → Categories lets the user add a category or subcategory, rename it, and change its color or icon. Default categories can't be deleted. Deleting a custom one reassigns its transactions.

### Manage labels
Settings → Labels lets the user add, rename or delete labels.

### Analytics
The user picks a month (◀ ▶) and Spending or Income. The summary tiles show Income, Spent and Net for the month.
- The donut chart shows each top-level category's share, with slices in the categories' fixed order. Past 7 slices, the smallest fold into "More".
- Below it, a list ranked by amount shows a bar, the amount and the percentage for each category.
- Tapping a slice highlights it, and the centre then shows its amount and percentage.
- Tapping a row, or tapping an already-highlighted slice, drills into the category's subcategories. **Back** returns.

### Appearance
Settings → Appearance offers Accent color (6 presets, Blue by default), Background (Midnight, Graphite, Black, Cloud, Paper, White; the base decides dark or light) and Font (System, Public Sans, Roboto, Oxanium). The accent is the only brand color; the other fixed colors are expense red, income green, and category and label colors. Changes apply live and are saved to `settings.theme`.

### Privacy and data
- Settings → Export data writes a CSV of all transactions and opens the share sheet.
- Settings → Erase all data asks for confirmation, deletes the database, and returns to onboarding.

## Phase 2 (not built)
- Native: a **Split** action after saving a transaction, which needs a login.
- Web: a working Supabase login, then the online features.
