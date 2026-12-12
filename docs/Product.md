# EXP — Product Overview

EXP is a personal expense tracker for Android, iOS and web, built with React Native (Expo) and gluestack-ui.

## Vision

- Record every expense, income and transfer quickly, offline, with no account needed.
- See where the money goes each month.
- Later (phase 2): split expenses with friends through an online account.

## Phases

| Phase | Scope | Status |
| --- | --- | --- |
| **Phase 1: Offline recording** | Local-only expense tracking on Android and iOS. Web shows a login page only. | Built; needs testing on a device |
| **Phase 2: Online features** | Supabase login, expense splitting with groups, and syncing user preferences such as the theme. | Not started |

## Phase 1 features

### Accounts
- There are three account types: **Cash**, **Bank** and **Credit** (credit cards).
- A new user gets **one Cash account and one Bank account**, with opening balances set during onboarding.
- Users can add more bank accounts and credit cards. Credit cards are optional during onboarding.
- An account has a **name** and an **icon**, and both can be edited from Settings. No account or card numbers are stored.
- The default Cash and Bank accounts **cannot be deleted**, but they can be renamed or edited.
- A custom account that has transactions is **archived**: hidden from pickers but kept in history. One without transactions is deleted.
- A credit card's balance is the **amount owed**. An optional credit limit can be set.

### Transactions
- Types: **Expense**, **Income** and **Transfer** (between two of the user's accounts, such as paying a card bill or withdrawing cash).
- Fields: amount, account (and destination account for a transfer), category and subcategory, labels, date and note.
- Transactions can be added, edited and deleted. **Balances are always derived** from the opening balance plus transactions, so they stay correct after any change.

### Categories and subcategories
- Expense and income categories are seeded on first launch. Each can have subcategories.
- Users can add, rename and delete their own categories. **Default categories cannot be deleted.**
- Deleting a category moves its transactions to the parent category, or to "Other".

### Labels
- Free-form tags on transactions, such as Work or Travel. A transaction can carry several labels.
- Predefined labels: Recurring, Reimbursable, Work, Personal, Travel. Users can create new ones from the transaction form or from Settings.
- The transaction list can be filtered by label.

### Analytics
- Month by month, with Expense/Income toggles.
- A pie (donut) chart by category. Tapping a slice drills into its subcategories.
- A legend shows each category's amount and percentage, the month total and the net (income minus expense).
- Transfers are excluded from the charts.

### Appearance
- **Dark theme by default**, on a plain background color, with solid card surfaces (no glass or blur).
- Settings → Appearance: accent color (Blue `#007AFF` by default, Violet, Ocean, Emerald, Sunset, Rose), background base (Midnight by default, Graphite, Black, Cloud, Paper, White; the base sets dark or light) and font (System, Public Sans, Roboto, Oxanium).
- The accent is the only brand color. Other fixed colors: expense red, income green, and category and label colors.
- The theme is stored locally in phase 1 and moves to the user account in phase 2.

### Currency
- A single currency is chosen at onboarding. It can be changed only while no transactions exist.
- Amounts are stored as integer minor units (for example paise or cents).

### Web
- The web build does **not** include the offline features. Every web URL shows the **Login page**.
- In phase 1 the login page is UI only. Submitting it says that online features are coming soon.

## Privacy and security (phase 1)

These are privacy-by-design measures. They are not a certification of legal compliance. Phase 2 stores data in the cloud and will need a legal and privacy review against the laws that apply, for example India's DPDP Act 2023 or the EU GDPR.

- All financial data stays **on the device** in a local SQLite database. There are no network calls, no analytics SDKs and no tracking.
- **Data minimisation:** no account or card numbers and no identity data.
- Android cloud backup is disabled (`allowBackup: false`), so financial data isn't copied off the device.
- All SQL uses bound parameters.
- **User rights:** export all data as CSV (portability), and **Erase all data** (deletion).
- A privacy notice is shown during onboarding and in Settings.
- **Planned:** encrypt the database at rest with SQLCipher, with its key in the OS keystore via `expo-secure-store`. This needs a development build, because Expo Go can't run SQLCipher. Phase 1 uses plain SQLite so the app runs in Expo Go.

## Tech stack

| Concern | Choice |
| --- | --- |
| Framework | Expo SDK 58, React Native, React 19, TypeScript |
| Navigation | Expo Router (`src/app/`) |
| UI | gluestack-ui v5 (alpha) on NativeWind v5 / Tailwind CSS v4; icons from `lucide-react-native` |
| Local storage | `expo-sqlite` (raw SQL, typed repositories in `src/db/repos`) |
| Charts | Custom donut chart on `react-native-svg`. The palette is validated for colour-blind separation and contrast (`src/theme/chart-colors.ts`). |
| Online (phase 2) | Supabase (auth and database) |

## Key decisions

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-11-22 | Plain SQLite for now; SQLCipher later | Keeps Expo Go usable during early development |
| 2026-11-22 | One currency, chosen at onboarding | Avoids exchange-rate complexity |
| 2026-11-22 | Transfer transaction type | Lets users pay card bills and move cash without double counting |
| 2026-11-22 | No app lock in phase 1 | User's choice |
| 2026-11-22 | Balances are derived, not stored | Add, edit and delete can never leave a balance wrong |
| 2026-11-22 | Labels are many-to-many | A transaction can carry several labels |
| 2026-11-22 | Dark, frosted-glass default theme | Requested look; the theme is user-configurable |
| 2026-11-22 | gluestack-ui v5 with NativeWind v5 | The current gluestack CLI installs this; `VariableContextProvider` applies accent themes at runtime |
| 2026-11-22 | App-level change notifier instead of SQLite change listeners | Predictable refreshes, and it also covers "Erase all data" |
| 2026-11-22 | Donut slices in fixed category order; legend ranked by amount | Stable neighbouring colours keep colour-blind separation; the ranked list gives exact comparison |
| 2026-11-24 | Plain background instead of gradient and orbs; default accent Blue `#007AFF` | User's choice |
| 2026-11-24 | Transaction form is a custom 75% bottom panel (`src/components/bottom-panel.tsx`) on a `transparentModal` route, not a native form sheet | Native sheets can grow past their detent when the keyboard opens; the panel keeps its height and lifts only the footer |
| 2026-11-23 | NativeWind's `react-native` import rewrite applies only to `src/` on native (`babel.config.js` override + `metro.config.js` resolver wrapper) | Its shim lacks newer React Native exports (e.g. `NativeComponentRegistry`), which crashed expo-router at startup in Expo Go |

## Project layout

```
src/
  app/            routes (Expo Router), only screens and layouts
  components/     surface (Card, Backdrop), screen, controls, finance rows, forms, charts
  components/ui/  gluestack-ui components the app uses (text, heading, button, switch, alert-dialog, toast, provider)
  db/             client (+ .web stub), migrations, events, types, repos/
  hooks/          useQuery
  lib/            money, dates, icons, id, export
  providers/      AppProvider (settings, theme, splash)
  theme/          accent presets, chart colours
```
