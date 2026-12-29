import { DomainError } from "./errors";

/** Integer minor units. For JPY, one minor unit is one yen. */
export type MoneyMinor = number;

export function assertPositiveMoney(amount: number, label = "Amount"): MoneyMinor {
  if (!Number.isInteger(amount) || !Number.isSafeInteger(amount)) {
    throw new DomainError("INVALID_MONEY", `${label} must be an integer number of minor units.`);
  }
  if (amount <= 0) {
    throw new DomainError("INVALID_MONEY", `${label} must be greater than zero.`);
  }
  return amount;
}

export function parsePositiveYen(input: string, label = "Amount"): MoneyMinor {
  const raw = input.trim();
  if (!/^[1-9][0-9]*$/.test(raw)) {
    throw new DomainError(
      "INVALID_MONEY",
      `${label} must be a whole number of yen greater than zero.`,
    );
  }
  if (raw.length > 15) {
    throw new DomainError("INVALID_MONEY", `${label} is too large.`);
  }
  return assertPositiveMoney(Number(raw), label);
}

export function sumMoney(amounts: MoneyMinor[]): MoneyMinor {
  return amounts.reduce((total, amount) => {
    if (!Number.isInteger(amount)) {
      throw new DomainError("INVALID_MONEY", "Totals can only include integer amounts.");
    }
    return total + amount;
  }, 0);
}

export function formatYen(amount: MoneyMinor): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "JPY",
    maximumFractionDigits: 0,
  }).format(amount);
}
