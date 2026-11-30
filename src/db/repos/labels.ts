import { newId } from '@/lib/id';

import { getDb } from '../client';
import { notifyDataChanged } from '../events';
import type { Label } from '../types';

export interface LabelWithCount extends Label {
  usage: number;
}

export async function listLabels(): Promise<LabelWithCount[]> {
  const db = await getDb();
  return db.getAllAsync<LabelWithCount>(
    `SELECT l.*, (SELECT COUNT(*) FROM transaction_labels tl WHERE tl.label_id = l.id) AS usage
     FROM labels l ORDER BY l.is_default DESC, l.name COLLATE NOCASE`,
  );
}

const LABEL_COLORS = ['#0EA5E9', '#22C55E', '#6366F1', '#F59E0B', '#EC4899', '#14B8A6', '#EF4444', '#A855F7'];

/** Creates a label, or returns the existing one with the same name (case-insensitive). */
export async function createLabel(name: string, color?: string): Promise<string> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Label name is required.');
  const db = await getDb();
  const existing = await db.getFirstAsync<{ id: string }>('SELECT id FROM labels WHERE name = ? COLLATE NOCASE', trimmed);
  if (existing) return existing.id;
  const count = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM labels');
  const id = newId();
  await db.runAsync(
    'INSERT INTO labels (id, name, color, is_default, created_at) VALUES (?, ?, ?, 0, ?)',
    id,
    trimmed,
    color ?? LABEL_COLORS[(count?.n ?? 0) % LABEL_COLORS.length],
    Date.now(),
  );
  notifyDataChanged();
  return id;
}

export async function renameLabel(id: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Label name is required.');
  const db = await getDb();
  const clash = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM labels WHERE name = ? COLLATE NOCASE AND id <> ?',
    trimmed,
    id,
  );
  if (clash) throw new Error('A label with this name already exists.');
  await db.runAsync('UPDATE labels SET name = ? WHERE id = ?', trimmed, id);
  notifyDataChanged();
}

/** Removes the label; transactions keep existing (link rows cascade). */
export async function deleteLabel(id: string) {
  const db = await getDb();
  await db.runAsync('DELETE FROM labels WHERE id = ?', id);
  notifyDataChanged();
}
