export interface CurrencyOption {
  code: string;
  name: string;
}

export const CURRENCIES: CurrencyOption[] = [
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'AED', name: 'UAE Dirham' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'SGD', name: 'Singapore Dollar' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'CHF', name: 'Swiss Franc' },
  { code: 'CNY', name: 'Chinese Yuan' },
];

const digitsCache = new Map<string, number>();

/** Number of minor-unit digits for a currency (2 for INR/USD, 0 for JPY). */
export function currencyDigits(currency: string): number {
  const cached = digitsCache.get(currency);
  if (cached != null) return cached;
  let digits = 2;
  try {
    digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    digits = 2;
  }
  digitsCache.set(currency, digits);
  return digits;
}

const formatterCache = new Map<string, Intl.NumberFormat>();

function formatter(currency: string, compact: boolean) {
  const key = `${currency}|${compact}`;
  let f = formatterCache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      notation: compact ? 'compact' : 'standard',
      maximumFractionDigits: compact ? 1 : currencyDigits(currency),
    });
    formatterCache.set(key, f);
  }
  return f;
}

/** Formats integer minor units, e.g. 123456 INR -> "₹1,234.56". */
export function formatMoney(minor: number, currency: string, opts: { compact?: boolean; signed?: boolean } = {}): string {
  const major = minor / 10 ** currencyDigits(currency);
  const text = formatter(currency, !!opts.compact).format(Math.abs(major));
  if (minor < 0) return `−${text}`;
  if (opts.signed && minor > 0) return `+${text}`;
  return text;
}

/**
 * Parses user input ("1,234.5") into integer minor units. Returns null when
 * the text is not a valid non-negative amount.
 */
export function parseMoney(text: string, currency: string, opts: { allowNegative?: boolean } = {}): number | null {
  let cleaned = text.replace(/[,\s]/g, '');
  let sign = 1;
  if (opts.allowNegative && /^[-−]/.test(cleaned)) {
    sign = -1;
    cleaned = cleaned.slice(1);
  }
  if (!cleaned) return null;
  const digits = currencyDigits(currency);
  const pattern = digits > 0 ? new RegExp(`^\\d+(\\.\\d{0,${digits}})?$`) : /^\d+$/;
  if (!pattern.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  const value = Number(whole) * 10 ** digits + Number((frac + '0'.repeat(digits)).slice(0, digits) || 0);
  return Number.isSafeInteger(value) ? sign * value : null;
}

/** Minor units -> editable text ("1234.50"). */
export function minorToInput(minor: number, currency: string): string {
  const digits = currencyDigits(currency);
  if (digits === 0) return String(minor);
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / 10 ** digits);
  const frac = String(abs % 10 ** digits).padStart(digits, '0');
  return `${sign}${whole}.${frac}`;
}

const OPS = '+−×÷';

/** Applies one keypad key to amount text: '0'–'9', '.', 'back', or an operator (+ − × ÷). */
export function applyAmountKey(text: string, key: string, currency: string): string {
  if (key === 'back') return text.slice(0, -1);
  const last = text.at(-1) ?? '';
  if (OPS.includes(key)) {
    if (!text) return text;
    // A second operator, or one after a bare '.', replaces it.
    return (OPS.includes(last) || last === '.' ? text.slice(0, -1) : text) + key;
  }
  const start = Math.max(...[...OPS].map((op) => text.lastIndexOf(op))) + 1;
  const digits = currencyDigits(currency);
  const [whole, frac] = text.slice(start).split('.');
  const head = text.slice(0, start);
  if (key === '.') return digits === 0 || frac !== undefined ? text : `${head}${whole || '0'}.`;
  if (frac !== undefined) return frac.length < digits ? text + key : text;
  if (whole.length >= 12) return text; // keeps minor units well inside a safe integer
  return whole === '0' ? head + key : text + key;
}

/** Evaluates keypad text ("12.5+3×2") into integer minor units, × and ÷ before + and −. Null when there is no finite result. */
export function evaluateAmount(text: string, currency: string): number | null {
  const tokens = text.replace(/[+−×÷]$/, '').split(/([+−×÷])/);
  let sum = 0;
  let sign = 1;
  let term = Number(tokens[0]);
  for (let i = 1; i < tokens.length; i += 2) {
    const n = Number(tokens[i + 1]);
    if (tokens[i] === '×') term *= n;
    else if (tokens[i] === '÷') term /= n;
    else {
      sum += sign * term;
      sign = tokens[i] === '+' ? 1 : -1;
      term = n;
    }
  }
  const value = Math.round((sum + sign * term) * 10 ** currencyDigits(currency));
  return Number.isSafeInteger(value) ? value : null;
}

export function currencySymbol(currency: string): string {
  try {
    const part = new Intl.NumberFormat(undefined, { style: 'currency', currency })
      .formatToParts(0)
      .find((p) => p.type === 'currency');
    return part?.value ?? currency;
  } catch {
    return currency;
  }
}
