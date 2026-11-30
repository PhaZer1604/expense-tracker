# EXP — To-Do Tracker

Legend: `[x]` done · `[ ]` pending · `[~]` in progress

## Phase 1: Offline recording

### 1. Documentation
- [x] Product.md: vision, features, phases, decisions
- [x] AppFlow.md: route map and flows
- [x] Schema.md: local DB schema and balance rules
- [x] ToDoTracker.md

### 2. Setup
- [x] Expo modules installed: sqlite, crypto, svg, datetimepicker, file-system, sharing, blur, linear-gradient, lucide-react-native
- [x] gluestack-ui v5 (alpha) with NativeWind v5 / Tailwind v4. Components are in `src/components/ui`.
  - Kept, because the app uses them: text, heading, button, switch, alert-dialog, toast and gluestack-ui-provider.
  - Removed as unused: select, modal, badge and spinner (they also failed typechecking), then on 2026-11-30 actionsheet, box, card, center, divider, fab, form-control, hstack, icon, input, pressable, textarea and vstack, plus the `@legendapp/motion` package. Add one back with `npx gluestack-ui@latest add <name>`.
  - AlertDialog, Toast and the provider have manual fixes. Re-running the gluestack CLI can overwrite them, so commit first and check the diff.
- [x] `app.json`: name EXP, `web.output: single`, `android.allowBackup: false`, dark splash and background
- [x] Config clean-up after the gluestack CLI:
  - `babel.config.js` no longer uses the conflicting `@` alias.
  - `tsconfig` paths point only to `src/*`.
  - `global.css` moved to `src/`.

### 3. Data layer
- [x] `db/client` (native) and `db/client.web` (stub). Verified: the web bundle contains no SQLite code.
- [x] Migrations keyed on `user_version`, with seed data (categories, labels)
- [x] Repositories: accounts, categories, labels, transactions, analytics, settings, onboarding
- [x] `useQuery` hook with live refresh through the `db/events` change notifier

### 4. Theme
- [x] Accent presets and `AppProvider` (dark by default, saved to `settings.theme`, CSS variables set through `VariableContextProvider`)
- [x] `GlassSurface` and `Backdrop`:
  - `Backdrop` is one plain color.
  - Only the tab bar frosts what is behind it: iOS uses Liquid Glass where available, otherwise `BlurView`.
  - When the glass setting is off, surfaces use a solid fallback.

### 5. Navigation and onboarding
- [x] Root layout with web and onboarding guards (`Stack.Protected`), plus `+not-found` redirect
- [x] Web login page (UI only)
- [x] Onboarding: welcome, currency, balances (Cash, default Bank, optional credit cards)

### 6. Transactions
- [x] Home tab: net worth, accounts by type, this month's income and spending, recent activity, FAB
- [x] Transaction form: add, edit, delete, transfer, category and subcategory, labels (including creating one inline), date, note. Opens in a 75% bottom panel.
- [x] Activity tab: grouped by day, filtered by month, type, account and label

### 7. Management
- [x] Accounts: add, edit, icon picker, archive or delete, restore. Default accounts are protected.
- [x] Categories and subcategories: add, edit, delete with reassignment. Default categories are protected.
- [x] Labels: add, rename, delete

### 8. Analytics
- [x] Monthly category totals, with transfers excluded
- [x] Donut chart (validated palette, fixed slice order, folds into "More" past 7 slices), ranked legend with bars, drill-down into subcategories

### 9. Settings
- [x] Appearance: mode, accent, glass
- [x] Currency (locked after the first transaction), CSV export, erase all data, privacy notice

### 10. Quality
- [x] `tsc --noEmit` passes
- [x] `expo lint` passes
- [x] `expo-doctor` passes (20/20)
- [x] Production export succeeds for Android, iOS and web
- [x] Fixed the Expo Go startup crash "Cannot read property 'get' of undefined". NativeWind's shim was being used by libraries in node_modules; now only `src/` uses it.
- [x] Fixed the web error "Encountered a script tag". Removed the inline `<script>` from the gluestack web provider.
- [ ] **Manual test pass on a device.** Run it in Expo Go on Android and iOS and walk the Verification checklist in the plan. Check especially the transaction panel with the keyboard open, the glass look and the color-opacity classes on native.

## Follow-ups (phase 1.x)
- [ ] Encrypt the database at rest with SQLCipher:
  - Turn on the `useSQLCipher` plugin.
  - Store the key in `expo-secure-store` and run `PRAGMA key` in `src/db/client.ts`.
  - Migrate the plaintext database with `sqlcipher_export`.
  - This needs a dev build.
- [ ] Optional: let users reorder categories (`sort_order` already exists)
- [ ] Optional: monthly trend view (a bar per month) next to the category donut

## Phase 2: Online (not started; do not begin until approved)
- [ ] Supabase project, auth (email/password), RLS policies
- [ ] Web login wired to Supabase, then the online features on web
- [ ] Native login (optional, needed only for splitting)
- [ ] Split an expense among a group of users (a "Split" action after saving a transaction)
- [ ] Sync the theme preference to the user account
- [ ] Legal and privacy review (DPDP or GDPR), privacy policy, data processing terms
