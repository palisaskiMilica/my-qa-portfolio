/**
 * Simulated FX conversion used by the API demo. Runs entirely in the browser
 * with fixed sample rates — no real system is called.
 */

export const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF'] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Sample rates: how many USD one unit of each currency buys. */
const USD_PER_UNIT: Record<Currency, number> = {
  EUR: 1.0842,
  USD: 1,
  GBP: 1.271,
  CHF: 1.1265,
};

export const MIN_CENTS = 1; // 0.01
export const MAX_CENTS = 1_000_000; // 10,000.00

export interface FxResponse {
  status: 200 | 400 | 422;
  body: Record<string, string | number>;
}

export function rate(from: Currency, to: Currency): number {
  return Math.round((USD_PER_UNIT[from] / USD_PER_UNIT[to]) * 10_000) / 10_000;
}

function formatCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

/**
 * Validates and converts an amount given as text.
 * `maxInclusive` is how the documented limit SHOULD behave; the demo passes
 * `false` while the planted boundary bug is active.
 */
export function convert(
  amountText: string,
  from: Currency,
  to: Currency,
  options: { maxInclusive: boolean },
): FxResponse {
  const trimmed = amountText.trim();
  // Thousands separators are fine when they are in the right places: 10,000.00
  const amount = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(trimmed) ? trimmed.replace(/,/g, '') : trimmed;
  if (amount === '') {
    return { status: 400, body: { error: 'VALIDATION_ERROR', message: 'amount is required' } };
  }
  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    return {
      status: 400,
      body: { error: 'VALIDATION_ERROR', message: 'amount must be a positive number with up to 2 decimals' },
    };
  }

  const [whole, fraction = ''] = amount.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));

  if (cents < MIN_CENTS) {
    return { status: 422, body: { error: 'AMOUNT_OUT_OF_RANGE', message: 'amount must be at least 0.01' } };
  }
  const overMax = options.maxInclusive ? cents > MAX_CENTS : cents >= MAX_CENTS;
  if (overMax) {
    return { status: 422, body: { error: 'AMOUNT_OUT_OF_RANGE', message: 'amount must not exceed 10000.00' } };
  }
  if (from === to) {
    return { status: 422, body: { error: 'SAME_CURRENCY', message: 'source and target currency must differ' } };
  }

  const fxRate = rate(from, to);
  const convertedCents = Math.round(cents * fxRate);
  return {
    status: 200,
    body: {
      amount: formatCents(cents),
      from,
      to,
      rate: fxRate.toFixed(4),
      converted: formatCents(convertedCents),
    },
  };
}
