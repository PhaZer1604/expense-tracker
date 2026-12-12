export type AccountType = "cash" | "bank" | "credit";
export type TransactionType = "expense" | "income" | "transfer";
export type CategoryKind = "expense" | "income";

export interface Account {
  id: string;
  type: AccountType;
  name: string;
  icon: string;
  opening_balance: number;
  credit_limit: number | null;
  is_default: number;
  is_archived: number;
  sort_order: number;
  created_at: number;
  updated_at: number;
}

/** Account with its derived current balance (credit: amount owed). */
export interface AccountWithBalance extends Account {
  balance: number;
  txn_count: number;
}

export interface Category {
  id: string;
  parent_id: string | null;
  kind: CategoryKind;
  name: string;
  icon: string;
  color: string;
  is_default: number;
  sort_order: number;
  created_at: number;
}

export interface Label {
  id: string;
  name: string;
  color: string;
  is_default: number;
  created_at: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  note: string | null;
  occurred_at: number;
  created_at: number;
  updated_at: number;
}

/** Transaction joined with display info for lists. */
export interface TransactionView extends Transaction {
  account_name: string;
  account_icon: string;
  to_account_name: string | null;
  category_name: string | null;
  category_icon: string | null;
  category_color: string | null;
  parent_category_name: string | null;
  labels: Pick<Label, "id" | "name" | "color">[];
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  note: string | null;
  occurred_at: number;
  label_ids: string[];
}

export type AccentId =
  | "blue"
  | "violet"
  | "ocean"
  | "emerald"
  | "sunset"
  | "rose";
export type BaseId =
  | "midnight"
  | "graphite"
  | "black"
  | "cloud"
  | "paper"
  | "white";
export type FontId = "system" | "public-sans" | "roboto" | "oxanium";

export interface ThemeSettings {
  accent: AccentId;
  base: BaseId;
  font: FontId;
}

export const DEFAULT_THEME: ThemeSettings = {
  accent: "blue",
  base: "midnight",
  font: "system",
};
