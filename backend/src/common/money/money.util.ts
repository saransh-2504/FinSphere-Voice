/**
 * Exact monetary arithmetic utilities.
 *
 * CRITICAL FINANCIAL RULE (PRD section 7.2 / 19.4):
 * Money is NEVER represented as a floating point number anywhere in the
 * backend. All amounts are stored and computed as BigInt minor units
 * (e.g. paise for INR: 1 rupee = 100 paise). This file is the ONLY place
 * that should perform money math; every other module must call into it.
 */

export class InvalidMoneyInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidMoneyInputError';
  }
}

/** Number of minor units per major currency unit, by ISO currency code. */
const MINOR_UNIT_EXPONENT: Record<string, number> = {
  INR: 2,
  USD: 2,
  EUR: 2,
};

export function minorUnitExponent(currency: string): number {
  const exponent = MINOR_UNIT_EXPONENT[currency.toUpperCase()];
  if (exponent === undefined) {
    throw new InvalidMoneyInputError(`Unsupported currency: ${currency}`);
  }
  return exponent;
}

/**
 * Converts a user-facing decimal string/number (e.g. "500", "500.50") into
 * exact integer minor units (BigInt). Rejects more decimal places than the
 * currency supports, and rejects any non-finite / NaN / scientific notation
 * input to avoid silent precision loss.
 */
export function toMinorUnits(amount: string | number, currency = 'INR'): bigint {
  const exponent = minorUnitExponent(currency);
  const raw = typeof amount === 'number' ? amount.toString() : amount.trim();

  if (!/^-?\d+(\.\d+)?$/.test(raw)) {
    throw new InvalidMoneyInputError(`Invalid monetary amount: "${raw}"`);
  }

  const negative = raw.startsWith('-');
  const unsigned = negative ? raw.slice(1) : raw;
  const [wholePart, fractionalPart = ''] = unsigned.split('.');

  if (fractionalPart.length > exponent) {
    throw new InvalidMoneyInputError(
      `Amount "${raw}" has more precision than ${currency} supports (max ${exponent} decimal places).`,
    );
  }

  const paddedFraction = fractionalPart.padEnd(exponent, '0');
  const combined = `${wholePart}${paddedFraction}`;
  const value = BigInt(combined);

  return negative ? -value : value;
}

/** Converts exact integer minor units back into a display decimal string. */
export function fromMinorUnits(amountMinor: bigint, currency = 'INR'): string {
  const exponent = minorUnitExponent(currency);
  const negative = amountMinor < 0n;
  const abs = negative ? -amountMinor : amountMinor;
  const divisor = 10n ** BigInt(exponent);
  const whole = abs / divisor;
  const fraction = (abs % divisor).toString().padStart(exponent, '0');
  const sign = negative ? '-' : '';
  return exponent === 0 ? `${sign}${whole}` : `${sign}${whole}.${fraction}`;
}

export function addMinor(a: bigint, b: bigint): bigint {
  return a + b;
}

export function subtractMinor(a: bigint, b: bigint): bigint {
  return a - b;
}

export function isNonNegative(amountMinor: bigint): boolean {
  return amountMinor >= 0n;
}

export function isPositive(amountMinor: bigint): boolean {
  return amountMinor > 0n;
}

/**
 * Serializes a BigInt-bearing record for JSON transport (BigInt is not
 * natively JSON serializable). Converts every bigint to its minor-unit
 * string representation so clients receive exact values, never floats.
 */
export function serializeBigInts<T>(value: T): T {
  if (typeof value === 'bigint') {
    return value.toString() as unknown as T;
  }
  if (value instanceof Date) {
    return value.toISOString() as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => serializeBigInts(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      out[key] = serializeBigInts(val);
    }
    return out as T;
  }
  return value;
}
