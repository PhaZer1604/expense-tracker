import { getDb } from "../client";
import { notifyDataChanged } from "../events";
import { DEFAULT_THEME, type ThemeSettings } from "../types";

export interface AppSettings {
  currency: string | null;
  onboardingComplete: boolean;
  theme: ThemeSettings;
}

async function getValue(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM settings WHERE key = ?",
    key,
  );
  return row?.value ?? null;
}

export async function setValue(key: string, value: string, notify = true) {
  const db = await getDb();
  await db.runAsync(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    key,
    value,
  );
  if (notify) notifyDataChanged();
}

export function parseTheme(raw: string | null): ThemeSettings {
  if (!raw) return DEFAULT_THEME;
  try {
    const { accent, base, font, mode } = JSON.parse(
      raw,
    ) as Partial<ThemeSettings> & { mode?: string };
    return {
      ...DEFAULT_THEME,
      accent: accent ?? DEFAULT_THEME.accent,
      font: font ?? DEFAULT_THEME.font,
      base: base ?? (mode === "light" ? "cloud" : "midnight"),
    };
  } catch {
    return DEFAULT_THEME;
  }
}

export async function getAppSettings(): Promise<AppSettings> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    "SELECT key, value FROM settings WHERE key IN ('currency', 'onboarding_complete', 'theme')",
  );
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    currency: map.get("currency") ?? null,
    onboardingComplete: map.get("onboarding_complete") === "1",
    theme: parseTheme(map.get("theme") ?? null),
  };
}

export async function getTheme(): Promise<ThemeSettings> {
  return parseTheme(await getValue("theme"));
}

export async function saveTheme(theme: ThemeSettings) {
  await setValue("theme", JSON.stringify(theme));
}

export async function setCurrency(code: string) {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM transactions",
  );
  if ((row?.n ?? 0) > 0) {
    throw new Error(
      "Currency can only be changed before any transactions are recorded.",
    );
  }
  await setValue("currency", code);
}
