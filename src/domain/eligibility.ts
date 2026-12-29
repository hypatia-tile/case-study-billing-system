import { periodBounds, type BillingPeriod } from "./billingPeriod";
import type { ContractStatus, CustomerStatus } from "./types";

export type AmountRevision = {
  amountMinor: number;
  effectiveFrom: string;
  recordedAt: string;
};

export type EligibilityInput = {
  customerStatus: CustomerStatus;
  contractStatus: ContractStatus;
  startDate: string;
  endDate: string | null;
  period: BillingPeriod;
  existingCharge: boolean;
};

export function contractOverlapsPeriod(
  startDate: string,
  endDate: string | null,
  period: BillingPeriod,
): boolean {
  const { start, end } = periodBounds(period);
  if (startDate > end) {
    return false;
  }
  if (endDate && endDate < start) {
    return false;
  }
  return true;
}

export function isEligibleForPeriod(input: EligibilityInput): boolean {
  if (input.existingCharge) {
    return false;
  }
  if (input.customerStatus !== "ACTIVE") {
    return false;
  }
  if (input.contractStatus !== "ACTIVE" && input.contractStatus !== "TERMINATED") {
    return false;
  }
  // A terminated contract remains billable for a period it still overlaps.
  // Future periods after the end date fail the overlap check.
  if (!contractOverlapsPeriod(input.startDate, input.endDate, input.period)) {
    return false;
  }
  if (input.contractStatus === "TERMINATED" && !input.endDate) {
    return false;
  }
  return true;
}

export function amountEffectiveOn(revisions: AmountRevision[], date: string): number {
  const applicable = revisions
    .filter((revision) => revision.effectiveFrom <= date)
    .sort((left, right) => {
      const byDate = left.effectiveFrom.localeCompare(right.effectiveFrom);
      if (byDate !== 0) {
        return byDate;
      }
      return left.recordedAt.localeCompare(right.recordedAt);
    });
  const selected = applicable.at(-1);
  if (!selected) {
    throw new Error(`No recurring amount is effective on ${date}.`);
  }
  return selected.amountMinor;
}

export function amountForBillingPeriod(revisions: AmountRevision[], period: BillingPeriod): number {
  return amountEffectiveOn(revisions, periodBounds(period).start);
}
