import { DomainError } from "./errors";

const PERIOD_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

export type BillingPeriod = string;

export function parseBillingPeriod(input: string): BillingPeriod {
  const value = input.trim();
  if (!PERIOD_PATTERN.test(value)) {
    throw new DomainError("INVALID_PERIOD", "Billing period must use the form YYYY-MM.");
  }
  return value;
}

export function periodBounds(period: BillingPeriod): { start: string; end: string } {
  const parsed = parseBillingPeriod(period);
  const [yearText, monthText] = parsed.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    start: `${parsed}-01`,
    end: `${parsed}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function currentPeriod(today: string): BillingPeriod {
  return parseBillingPeriod(today.slice(0, 7));
}
