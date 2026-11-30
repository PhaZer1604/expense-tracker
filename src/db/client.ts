import * as SQLite from 'expo-sqlite';

import { notifyDataChanged } from './events';
import { migrate } from './migrations';

export const DATABASE_NAME = 'exp.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function open(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  // Phase 1.x (SQLCipher): run `PRAGMA key = '<key from expo-secure-store>'` here,
  // before any other statement. Requires `useSQLCipher` in the expo-sqlite plugin.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await migrate(db);
  return db;
}

/** The single shared database connection (opened and migrated lazily). */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = open().catch((e) => {
      dbPromise = null;
      throw e;
    });
  }
  return dbPromise;
}

/** Deletes the database file and recreates an empty, migrated one. */
export async function eraseDatabase(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    await db.closeAsync();
    dbPromise = null;
  }
  await SQLite.deleteDatabaseAsync(DATABASE_NAME);
  await getDb();
  notifyDataChanged();
}

export const isDatabaseSupported = true;
