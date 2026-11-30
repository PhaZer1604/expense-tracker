import { newId } from '@/lib/id';

import { getDb } from '../client';
import { notifyDataChanged } from '../events';
import { OTHER_EXPENSE_ID, OTHER_INCOME_ID } from '../migrations';
import type { Category, CategoryKind } from '../types';

export interface CategoryNode extends Category {
  children: Category[];
}

export async function listCategories(kind?: CategoryKind): Promise<Category[]> {
  const db = await getDb();
  if (kind) {
    return db.getAllAsync<Category>(
      'SELECT * FROM categories WHERE kind = ? ORDER BY sort_order, created_at, name',
      kind,
    );
  }
  return db.getAllAsync<Category>('SELECT * FROM categories ORDER BY kind, sort_order, created_at, name');
}

export async function listCategoryTree(kind: CategoryKind): Promise<CategoryNode[]> {
  const all = await listCategories(kind);
  const roots: CategoryNode[] = all.filter((c) => !c.parent_id).map((c) => ({ ...c, children: [] }));
  const byId = new Map(roots.map((r) => [r.id, r]));
  for (const c of all) {
    if (c.parent_id) byId.get(c.parent_id)?.children.push(c);
  }
  return roots;
}

export async function getCategory(id: string): Promise<Category | null> {
  const db = await getDb();
  return db.getFirstAsync<Category>('SELECT * FROM categories WHERE id = ?', id);
}

export interface CategoryInput {
  kind: CategoryKind;
  parent_id: string | null;
  name: string;
  icon: string;
  color: string;
}

export async function createCategory(input: CategoryInput) {
  const db = await getDb();
  if (input.parent_id) {
    const parent = await getCategory(input.parent_id);
    if (!parent) throw new Error('Parent category not found.');
    if (parent.parent_id) throw new Error('Subcategories cannot have their own subcategories.');
    if (parent.kind !== input.kind) throw new Error('Subcategory must match its parent type.');
  }
  const id = newId();
  const order = await db.getFirstAsync<{ n: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM categories WHERE kind = ? AND parent_id IS ?',
    input.kind,
    input.parent_id,
  );
  await db.runAsync(
    `INSERT INTO categories (id, parent_id, kind, name, icon, color, is_default, sort_order, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    id,
    input.parent_id,
    input.kind,
    input.name.trim(),
    input.icon,
    input.color,
    order?.n ?? 0,
    Date.now(),
  );
  notifyDataChanged();
  return id;
}

export async function updateCategory(id: string, input: Pick<CategoryInput, 'name' | 'icon' | 'color'>) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE categories SET name = ?, icon = ?, color = ? WHERE id = ?', input.name.trim(), input.icon, input.color, id);
    // Subcategories share their parent's color.
    await db.runAsync('UPDATE categories SET color = ? WHERE parent_id = ?', input.color, id);
  });
  notifyDataChanged();
}

/**
 * Deletes a custom category. Its transactions (and those of its
 * subcategories) move to its parent, or to the default "Other" category.
 */
export async function deleteCategory(id: string) {
  const db = await getDb();
  const cat = await getCategory(id);
  if (!cat) return;
  if (cat.is_default) throw new Error('Default categories cannot be deleted.');
  const target = cat.parent_id ?? (cat.kind === 'expense' ? OTHER_EXPENSE_ID : OTHER_INCOME_ID);
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE transactions SET category_id = ?, updated_at = ? WHERE category_id = ? OR category_id IN (SELECT id FROM categories WHERE parent_id = ?)',
      target,
      Date.now(),
      id,
      id,
    );
    await db.runAsync('DELETE FROM categories WHERE parent_id = ?', id);
    await db.runAsync('DELETE FROM categories WHERE id = ?', id);
  });
  notifyDataChanged();
}

export async function countCategoryUsage(id: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM transactions WHERE category_id = ? OR category_id IN (SELECT id FROM categories WHERE parent_id = ?)',
    id,
    id,
  );
  return row?.n ?? 0;
}
