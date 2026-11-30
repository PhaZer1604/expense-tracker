import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'exp.db';

export function getDb(): Promise<SQLiteDatabase> {
  return Promise.reject(new Error('Local database is not available on web.'));
}

export async function eraseDatabase(): Promise<void> {
  throw new Error('Local database is not available on web.');
}

export const isDatabaseSupported = false;
