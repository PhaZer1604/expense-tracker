import { getDb } from '../client';
import type { CategoryKind } from '../types';

export interface CategoryTotal {
  id: string;
  name: string;
  icon: string;
  color: string;
  total: number;
  sort_order: number;
  is_parent_self?: boolean;
  has_children?: boolean;
}

export interface MonthSummary {
  income: number;
  expense: number;
}

/** Income/expense totals for [from, to). Transfers are excluded. */
export async function getMonthSummary(from: number, to: number): Promise<MonthSummary> {
  const db = await getDb();
  const row = await db.getFirstAsync<MonthSummary>(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0) AS expense
     FROM transactions WHERE occurred_at >= ? AND occurred_at < ? AND type <> 'transfer'`,
    from,
    to,
  );
  return row ?? { income: 0, expense: 0 };
}

/**
 * Totals per top-level category (subcategories rolled up), in the categories'
 * fixed order so chart colors keep stable neighbours.
 */
export async function getTopLevelTotals(kind: CategoryKind, from: number, to: number): Promise<CategoryTotal[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Omit<CategoryTotal, 'has_children'> & { child_count: number }>(
    `SELECT r.id, r.name, r.icon, r.color, r.sort_order, SUM(t.amount) AS total,
       (SELECT COUNT(*) FROM categories k WHERE k.parent_id = r.id) AS child_count
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     JOIN categories r ON r.id = COALESCE(c.parent_id, c.id)
     WHERE t.type = ? AND t.occurred_at >= ? AND t.occurred_at < ?
     GROUP BY r.id
     ORDER BY r.sort_order, r.created_at`,
    kind,
    from,
    to,
  );
  return rows.map(({ child_count, ...r }) => ({ ...r, has_children: child_count > 0 }));
}

/** Totals per subcategory of `parentId`; spending booked directly on the parent is its own slice. */
export async function getSubcategoryTotals(parentId: string, from: number, to: number): Promise<CategoryTotal[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<CategoryTotal & { parent_id: string | null }>(
    `SELECT c.id, c.name, c.icon, c.color, c.parent_id, c.sort_order, SUM(t.amount) AS total
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE t.type <> 'transfer' AND (c.id = ? OR c.parent_id = ?) AND t.occurred_at >= ? AND t.occurred_at < ?
     GROUP BY c.id
     ORDER BY (c.parent_id IS NOT NULL), c.sort_order, c.created_at`,
    parentId,
    parentId,
    from,
    to,
  );
  return rows.map(({ parent_id, ...r }) => ({ ...r, is_parent_self: parent_id === null }));
}
