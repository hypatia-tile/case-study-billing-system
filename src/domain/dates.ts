import { DomainError } from "./errors";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function parseIsoDate(input: string, label = "Date"): string {
  const value = input.trim();
  if (!DATE_PATTERN.test(value)) {
    throw new DomainError("INVALID_DATE", `${label} must use the form YYYY-MM-DD.`);
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new DomainError("INVALID_DATE", `${label} is not a real calendar date.`);
  }
  return value;
}

export function assertDateOrder(start: string, end: string | null, label = "End date"): void {
  if (end && end < start) {
    throw new DomainError("INVALID_DATE", `${label} must not precede the start date.`);
  }
}
